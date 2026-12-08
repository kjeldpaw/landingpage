import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DIST, page } from './site';

/** The source photo, `PFK.jpg`, is 111 KB at 500×500. */
const SOURCE_BYTES = 111_000;

describe('Portrait', () => {
  it('shows a photo of Paw with alt text', async () => {
    const portrait = (await page()).querySelector('img[alt*="Paw Figgé Kjeldgaard"]');

    expect(portrait).not.toBeNull();
  });

  it('is optimised at build time and served from figge.dk', async () => {
    const portrait = (await page()).querySelector('img[alt*="Paw Figgé Kjeldgaard"]')!;
    const src = portrait.getAttribute('src')!;

    expect(src).toMatch(/^\/_astro\/.+\.webp$/);
    expect((await stat(join(DIST, src))).size).toBeLessThan(SOURCE_BYTES);
    expect(portrait.getAttribute('width')).toBeTruthy();
    expect(portrait.getAttribute('height')).toBeTruthy();
  });
});
