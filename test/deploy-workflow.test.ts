/**
 * The deploy workflow is config, not site output, so it sits outside the
 * built-site seam. These tests read it as GitHub Actions would and check the
 * promises ticket #47 makes: when it runs, what gates the deploy, how the
 * mirror behaves and where credentials come from.
 */
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { ROOT } from './site';

const WORKFLOW = join(ROOT, '.github', 'workflows', 'deploy.yml');

interface Step {
  name?: string;
  uses?: string;
  run?: string;
  env?: Record<string, string>;
}
interface Job {
  if?: string;
  needs?: string | string[];
  steps: Step[];
}
interface Workflow {
  on: Record<string, { branches?: string[] } | null>;
  jobs: Record<string, Job>;
}

const text = () => readFile(WORKFLOW, 'utf8');
const workflow = async () => parse(await text()) as Workflow;
const runs = (job: Job) => job.steps.map((s) => s.run ?? '').join('\n');

/** The job that runs the lftp mirror. */
async function deployJob(): Promise<[string, Job]> {
  const jobs = Object.entries((await workflow()).jobs).filter(([, job]) => /\blftp\b/.test(runs(job)));
  expect(jobs).toHaveLength(1);
  return jobs[0];
}

describe('deploy workflow', () => {
  it('runs on pushes to master and on pull requests', async () => {
    const { on } = await workflow();
    expect(on.push?.branches).toEqual(['master']);
    expect(on).toHaveProperty('pull_request');
  });

  it('installs, tests and builds in a job that never deploys', async () => {
    const { jobs } = await workflow();
    const ci = Object.values(jobs).filter((job) => !/\blftp\b/.test(runs(job)));
    const commands = ci.map(runs).join('\n');
    expect(commands).toMatch(/^npm ci$/m);
    expect(commands).toMatch(/^npm test$/m);
    expect(commands).toMatch(/^npm run build$/m);
    for (const job of ci) expect(job.if ?? '').not.toContain('DEPLOY_ENABLED');
  });

  it('deploys only after the tests pass, on a push to master, with the deploy switch on', async () => {
    const [, deploy] = await deployJob();
    const { jobs } = await workflow();
    const testing = Object.keys(jobs).filter((name) => /^npm test$/m.test(runs(jobs[name])));
    expect([deploy.needs].flat()).toEqual(expect.arrayContaining(testing));

    const gate = (deploy.if ?? '').replace(/\s+/g, ' ');
    expect(gate).toContain("vars.DEPLOY_ENABLED == 'true'");
    expect(gate).toContain("github.event_name == 'push'");
    expect(gate).toContain("github.ref == 'refs/heads/master'");
    expect(gate).not.toMatch(/\|\||always\(\)/);
  });

  it('mirrors the build to the web root, deleting stale files, one transfer at a time', async () => {
    const [, deploy] = await deployJob();
    const mirror = runs(deploy).match(/^\s*mirror\b.*$/m)?.[0] ?? '';
    expect(mirror).toMatch(/\s(-R|--reverse)\b/);
    expect(mirror).toMatch(/\s--delete\b/);
    expect(mirror).toMatch(/\sdist\/?\s/);
    const parallel = Number(mirror.match(/--parallel=(\d+)/)?.[1] ?? 1);
    expect(parallel).toBeLessThanOrEqual(2);
  });

  it('uses a plain lftp step, not a third-party deploy action', async () => {
    const { jobs } = await workflow();
    const actions = Object.values(jobs).flatMap((job) => job.steps.flatMap((s) => (s.uses ? [s.uses] : [])));
    for (const action of actions) expect(action).toMatch(/^actions\//);
  });

  it('reads the SFTP credentials only from secrets, and only in the deploy job', async () => {
    const [deployName, deploy] = await deployJob();
    const { jobs } = await workflow();
    for (const [name, job] of Object.entries(jobs)) {
      if (name !== deployName) expect(JSON.stringify(job)).not.toContain('secrets.');
    }
    const env = Object.assign({}, ...deploy.steps.map((s) => s.env ?? {}));
    for (const key of ['SFTP_HOST', 'SFTP_USER', 'LFTP_PASSWORD', 'SFTP_REMOTE_PATH']) {
      expect(env[key]).toMatch(/^\$\{\{ secrets\.SFTP_[A-Z_]+ \}\}$/);
    }
    // The password reaches lftp through the environment, never the command line.
    expect(runs(deploy)).toContain('--env-password');
    expect(runs(deploy)).not.toMatch(/PASSWORD/);
  });

  it('logs in with an SFTP private key when one is set, else the password', async () => {
    const [, deploy] = await deployJob();
    const env = Object.assign({}, ...deploy.steps.map((s) => s.env ?? {}));
    expect(env.SFTP_PRIVATE_KEY).toBe('${{ secrets.SFTP_PRIVATE_KEY }}');

    const script = runs(deploy);
    // The key is used only when set, from a private file, through ssh's -i.
    expect(script).toMatch(/if \[ -n "\$SFTP_PRIVATE_KEY" \]/);
    expect(script).toMatch(/(chmod 600|install -m 600)/);
    expect(script).toMatch(/sftp:connect-program[^\n]*-i /);
    // Neither secret is ever interpolated into a command line.
    for (const step of deploy.steps) expect(step.run ?? '').not.toContain('${{');
  });

  it('is documented in the README: the deploy switch and every secret it reads', async () => {
    const readme = await readFile(join(ROOT, 'README.md'), 'utf8');
    const names = new Set([...(await text()).matchAll(/\b(?:secrets|vars)\.([A-Z_]+)/g)].map((m) => m[1]));
    expect([...names]).toContain('DEPLOY_ENABLED');
    for (const name of names) expect(readme).toContain(`\`${name}\``);
  });
});
