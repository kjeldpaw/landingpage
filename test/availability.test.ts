import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildSite, page, ROOT } from './site';

const PROFILE = 'profile/profile.yaml';

/** The real Profile with its `availability` line replaced. */
async function profileWithAvailability(line: string): Promise<string> {
  const yaml = await readFile(join(ROOT, 'src', 'content', PROFILE), 'utf8');
  return yaml.replace(/^availability:.*$/m, line);
}

describe('Availability', () => {
  it('shows when Paw is next available in the hero', async () => {
    const hero = (await page()).querySelector('body > header')!;

    expect(hero.text).toContain('$ available --from 2027-07');
  });

  it('reads the month from the Profile data', async () => {
    const site = await buildSite({
      [PROFILE]: await profileWithAvailability('availability: "2028-01"'),
    });
    expect(site.ok, site.output).toBe(true);

    const hero = (await site.page()).querySelector('body > header')!;
    expect(hero.text).toContain('$ available --from 2028-01');
    expect(hero.text).not.toContain('2027-07');
  });

  it('is absent when the field is empty', async () => {
    const site = await buildSite({ [PROFILE]: await profileWithAvailability('availability:') });
    expect(site.ok, site.output).toBe(true);

    expect((await site.page()).text).not.toContain('available --from');
  });

  it('fails the build when it is not a month', async () => {
    const site = await buildSite({
      [PROFILE]: await profileWithAvailability('availability: July 2027'),
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/availability/);
  });
});
