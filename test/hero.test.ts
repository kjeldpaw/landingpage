import { describe, expect, it } from 'vitest';
import { buildSite, page } from './site';

describe('hero', () => {
  it('shows Paw’s name and headline', async () => {
    const hero = (await page()).querySelector('body > header')!;

    expect(hero.querySelector('h1')?.text.trim()).toBe('Paw Figgé Kjeldgaard');
    expect(hero.text).toContain('Lead Developer & Platform Engineer');
  });

  it('reads the name and headline from the Profile data', async () => {
    const site = await buildSite({
      'profile/profile.yaml':
        'name: Ada Lovelace\nheadline: Analytical Engine Programmer\n' +
        'portrait:\n  src: ./portrait.jpg\n  alt: Ada Lovelace\n' +
        'about:\n  - Notes on the Analytical Engine.\n',
    });
    expect(site.ok, site.output).toBe(true);

    const hero = (await site.page()).querySelector('body > header')!;
    expect(hero.querySelector('h1')?.text.trim()).toBe('Ada Lovelace');
    expect(hero.text).toContain('Analytical Engine Programmer');
    expect(hero.text).not.toContain('Paw Figgé Kjeldgaard');
  });

  it('fails the build when the Profile has no headline', async () => {
    const site = await buildSite({ 'profile/profile.yaml': 'name: Paw Figgé Kjeldgaard\n' });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/headline/);
  });
});
