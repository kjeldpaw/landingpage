import { describe, expect, it } from 'vitest';
import { buildSite, page } from './site';

const aboutOf = (html: Awaited<ReturnType<typeof page>>) =>
  html.querySelectorAll('main > section').find((s) => s.querySelector('h2')?.text.trim() === 'About')!;

describe('About', () => {
  it('introduces Paw in about three short paragraphs', async () => {
    const paragraphs = aboutOf(await page()).querySelectorAll('p');

    expect(paragraphs).toHaveLength(3);
    const text = paragraphs.map((p) => p.text).join(' ');
    expect(text).toContain('OpenShift');
    expect(text).toContain('Quarkus');
    expect(text).toMatch(/\bAI\b/);
  });

  it('reads its paragraphs, in order, from the Profile data', async () => {
    const site = await buildSite({
      'profile/profile.yaml':
        'name: Ada Lovelace\nheadline: Analytical Engine Programmer\n' +
        'portrait:\n  src: ./portrait.jpg\n  alt: Ada Lovelace\n' +
        'about:\n  - First, the engine.\n  - Then, the notes.\n',
    });
    expect(site.ok, site.output).toBe(true);

    const paragraphs = aboutOf(await site.page()).querySelectorAll('p').map((p) => p.text.trim());
    expect(paragraphs).toEqual(['First, the engine.', 'Then, the notes.']);
  });

  it('fails the build when the Profile has no About', async () => {
    const site = await buildSite({
      'profile/profile.yaml':
        'name: Ada Lovelace\nheadline: Analytical Engine Programmer\n' +
        'portrait:\n  src: ./portrait.jpg\n  alt: Ada Lovelace\n',
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/about/);
  });
});
