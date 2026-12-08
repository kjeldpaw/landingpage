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
});
