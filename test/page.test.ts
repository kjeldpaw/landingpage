import { describe, expect, it } from 'vitest';
import { page } from './site';

describe('home page', () => {
  it('shows the sections in order: hero, About, CV, Open source, Contact', async () => {
    const html = await page();
    // The hero is the page banner; the other sections are regions of <main>.
    // Each landmark is named by its first heading.
    const landmarks = html
      .querySelectorAll('body > header, main > section')
      .map((el) => el.querySelector('h1, h2')?.text.trim());

    expect(landmarks).toEqual(['Paw Figgé Kjeldgaard', 'About', 'CV', 'Open source', 'Contact']);
  });
});
