/**
 * The built-site test harness: the project's single test seam.
 *
 * - `page()` parses the production build made once by `global-setup.ts`.
 * - `buildSite()` builds the site from a copy of `src/content/` with some
 *   files replaced or removed, so a test can show that bad content fails
 *   the build (or that different content renders differently).
 */
import { execFile } from 'node:child_process';
import { stripVTControlCharacters } from 'node:util';
import { cp, mkdtemp, readFile, rm, writeFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse, type HTMLElement } from 'node-html-parser';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DIST = join(ROOT, 'dist');
const CONTENT = join(ROOT, 'src', 'content');
const ASTRO = join(ROOT, 'node_modules', 'astro', 'bin', 'astro.mjs');

export interface BuildResult {
  ok: boolean;
  /** Combined stdout and stderr of `astro build`. */
  output: string;
}

/** Run `astro build` with the given environment overrides. */
export function astroBuild(env: Record<string, string> = {}): Promise<BuildResult> {
  return new Promise((done) => {
    execFile(
      process.execPath,
      [ASTRO, 'build'],
      { cwd: ROOT, env: { ...process.env, FORCE_COLOR: '0', NO_COLOR: '1', ...env }, maxBuffer: 64 * 1024 * 1024 },
      (error, stdout, stderr) =>
        done({ ok: !error, output: stripVTControlCharacters(`${stdout}\n${stderr}`) }),
    );
  });
}

/** Parse a file from the production build (default: the home page). */
export async function page(path = 'index.html'): Promise<HTMLElement> {
  return parse(await readFile(join(DIST, path), 'utf8'));
}

export interface FixtureBuild extends BuildResult {
  /** Parse a file from this build's output (only meaningful when `ok`). */
  page(path?: string): Promise<HTMLElement>;
}

/**
 * Build the site from a copy of `src/content/` with `files` applied.
 * Keys are paths relative to the content directory (e.g. `profile/profile.yaml`);
 * a string value replaces the file, `null` deletes it.
 */
export async function buildSite(files: Record<string, string | null> = {}): Promise<FixtureBuild> {
  const work = await mkdtemp(join(tmpdir(), 'figge-fixture-'));
  const contentDir = join(work, 'content');
  const outDir = join(work, 'dist');
  await cp(CONTENT, contentDir, { recursive: true });
  for (const [path, contents] of Object.entries(files)) {
    const target = join(contentDir, path);
    if (contents === null) {
      await rm(target, { force: true });
    } else {
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, contents);
    }
  }
  const result = await astroBuild({
    FIGGE_CONTENT_DIR: contentDir,
    FIGGE_OUT_DIR: outDir,
    FIGGE_CACHE_DIR: join(work, 'cache'),
  });
  return {
    ...result,
    page: async (path = 'index.html') => parse(await readFile(join(outDir, path), 'utf8')),
  };
}
