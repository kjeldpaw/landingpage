import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { HTMLElement } from 'node-html-parser';
import { DIST, buildSite, page } from './site';

function contact(html: HTMLElement): HTMLElement {
  const section = html
    .querySelectorAll('main > section')
    .find((el) => el.querySelector('h2')?.text.trim() === 'Contact');
  if (!section) throw new Error('No Contact section');
  return section;
}

const hrefs = (el: HTMLElement) => el.querySelectorAll('a').map((a) => a.getAttribute('href'));

describe('Contact', () => {
  it('shows the company, CVR, email, LinkedIn and GitHub', async () => {
    const section = contact(await page());

    expect(section.text).toContain('Figgé Consulting');
    expect(section.text).toContain('40500529');
    expect(section.text).toContain('paw@figge.dk');
    expect(hrefs(section)).toEqual(
      expect.arrayContaining([
        'mailto:paw@figge.dk',
        'https://www.linkedin.com/in/pawfk',
        'https://github.com/kjeldpaw',
      ]),
    );
  });

  it('reads the details from the Contact data', async () => {
    const site = await buildSite({
      'contact/contact.yaml': [
        'company: Analytical Engines Ltd',
        'cvr: "12345678"',
        'email: ada@example.com',
        'linkedin: https://www.linkedin.com/in/ada',
        'github: https://github.com/ada',
        '',
      ].join('\n'),
    });
    expect(site.ok, site.output).toBe(true);

    const section = contact(await site.page());
    expect(section.text).toContain('Analytical Engines Ltd');
    expect(section.text).toContain('12345678');
    expect(section.text).not.toContain('40500529');
    expect(hrefs(section)).toEqual(
      expect.arrayContaining([
        'mailto:ada@example.com',
        'https://www.linkedin.com/in/ada',
        'https://github.com/ada',
      ]),
    );
  });

  it('names the company from the Contact data in the meta description', async () => {
    const description = (html: HTMLElement) =>
      html.querySelector('meta[name="description"]')?.getAttribute('content') ?? '';
    expect(description(await page())).toContain('Figgé Consulting');

    const site = await buildSite({
      'contact/contact.yaml': [
        'company: Analytical Engines Ltd',
        'cvr: "12345678"',
        'email: ada@example.com',
        'linkedin: https://www.linkedin.com/in/ada',
        'github: https://github.com/ada',
        '',
      ].join('\n'),
    });
    expect(site.ok, site.output).toBe(true);
    expect(description(await site.page())).toContain('Analytical Engines Ltd');
    expect(description(await site.page())).not.toContain('Figgé Consulting');
  });

  it('fails the build when the CVR is not eight digits', async () => {
    const site = await buildSite({
      'contact/contact.yaml': [
        'company: Figgé Consulting',
        'cvr: "4050"',
        'email: paw@figge.dk',
        'linkedin: https://www.linkedin.com/in/pawfk',
        'github: https://github.com/kjeldpaw',
        '',
      ].join('\n'),
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/cvr/);
  });
});

describe('privacy', () => {
  it('never shows a street address', async () => {
    const html = await readFile(join(DIST, 'index.html'), 'utf8');
    const text = (await page()).text;

    // A Danish street address: street name ending in a common suffix, then a house number.
    const street = /\p{L}+(vej|gade|allé|alle|vænget|stræde|plads|torv|bakken|parken)\s+\d+/iu;
    expect(html).not.toMatch(street);
    expect(text).not.toMatch(/c\/o/i);
  });

  it('never links to Facebook', async () => {
    const html = await readFile(join(DIST, 'index.html'), 'utf8');

    expect(html).not.toMatch(/facebook/i);
  });
});
