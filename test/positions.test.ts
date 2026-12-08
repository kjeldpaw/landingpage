import { describe, expect, it } from 'vitest';
import type { HTMLElement } from 'node-html-parser';
import { buildSite, page } from './site';

/** Every Position on the CV timeline, in page order: one list item per Position. */
async function positions(html?: HTMLElement): Promise<HTMLElement[]> {
  const cv = (html ?? (await page())).querySelector('#cv')!.closest('section')!;
  return cv.querySelectorAll('ol > li');
}

/** A Position's start month (YYYY-MM): the first date it shows. */
const start = (position: HTMLElement) => position.querySelector('time')?.getAttribute('datetime');

describe('CV timeline', () => {
  it('lists Positions newest first, from Norlys (2026) back to Politiken (1997)', async () => {
    const all = await positions();
    const starts = all.map(start);

    expect(all[0].text).toContain('Norlys');
    expect(starts[0]).toBe('2026-02');
    expect(all.at(-1)!.text).toContain('Politiken');
    expect(starts.at(-1)).toBe('1997-08');
    expect(starts).toEqual([...starts].sort().reverse());
  });

  it('shows "via 7N" only on the Norlys 2019–2024 Position', async () => {
    const withIntermediary = (await positions()).filter((p) => /via 7N/.test(p.text));

    expect(withIntermediary).toHaveLength(1);
    expect(withIntermediary[0].text).toContain('Norlys');
    expect(withIntermediary.map(start)).toEqual(['2019-08']);
    expect(withIntermediary[0].querySelectorAll('time').at(1)?.getAttribute('datetime')).toBe('2024-12');
  });

  it('fails the build when a Position has no start date', async () => {
    const site = await buildSite({
      'positions/2025-01-jysk.yaml': 'company: JYSK\ntitle: Senior Java Developer\nend: "2026-01"\n',
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/start: Required/);
  });

  it('fails the build when a Project has no description', async () => {
    const site = await buildSite({
      'positions/2025-01-jysk.yaml': [
        'company: JYSK',
        'title: Senior Java Developer',
        'start: "2025-01"',
        'projects:',
        '  - name: Payment services',
        '    start: "2025-11"',
      ].join('\n'),
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/description: Required/);
  });

  it('fails the build on an unknown Intermediary', async () => {
    const site = await buildSite({
      'positions/2025-01-jysk.yaml':
        'company: JYSK\ntitle: Senior Java Developer\nstart: "2025-01"\nintermediary: Acme Staffing\n',
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/intermediary/);
  });
});
