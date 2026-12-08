import { describe, expect, it } from 'vitest';
import type { HTMLElement } from 'node-html-parser';
import { buildSite, page } from './site';

/** The part of the CV introduced by the heading `name` (an h3 inside the CV section). */
function cvPart(html: HTMLElement, name: string): HTMLElement {
  const cv = html.querySelector('section[aria-labelledby="cv"]')!;
  const part = cv
    .querySelectorAll('section')
    .find((section) => section.querySelector('h3')?.text.trim() === name);
  if (!part) throw new Error(`No CV part headed "${name}"`);
  return part;
}

/** The text of each list item in `el`, whitespace collapsed. */
function items(el: HTMLElement): string[] {
  return el.querySelectorAll('li').map((li) => li.text.replace(/\s+/g, ' ').trim());
}

describe('education', () => {
  it('lists both degrees with institution and years', async () => {
    const education = items(cvPart(await page(), 'Education'));

    expect(education).toEqual([
      expect.stringMatching(/Master of IT, Software Construction.*Aarhus University.*2008–2012/),
      expect.stringMatching(/B\.Sc\. EE.*Ingeniørhøjskolen København Teknikum.*1994–1998/),
    ]);
  });
});

describe('certifications and courses', () => {
  it('lists current certifications and courses with their issuer', async () => {
    const certifications = items(cvPart(await page(), 'Certifications and courses'));

    expect(certifications).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/TOGAF 9\.1.*The Open Group.*2015/),
        expect.stringMatching(/AI Coding Crash Course.*AI Hero.*2026/),
        expect.stringMatching(/Principles of Reactive Programming.*Coursera/),
        expect.stringMatching(/Application Development with EAP 6.*Red Hat/),
      ]),
    );
  });

  it('leaves out the Red Hat Delivery Specialist certification, which expired in Jan 2021', async () => {
    const section = cvPart(await page(), 'Certifications and courses');

    expect(section.text).not.toContain('Delivery Specialist');
  });

  it('decides from each entry’s expiry date, compared with the build time', async () => {
    const site = await buildSite({
      'certifications/lapsed.yaml':
        'name: Lapsed Fixture Certificate\nissuer: Fixture Board\nissued: 1999\nexpires: 2000-06\n',
      'certifications/current.yaml':
        'name: Current Fixture Certificate\nissuer: Fixture Board\nissued: 2020\nexpires: 2099-12\n',
    });
    expect(site.ok, site.output).toBe(true);

    const section = cvPart(await site.page(), 'Certifications and courses');
    expect(section.text).not.toContain('Lapsed Fixture Certificate');
    expect(section.text).toContain('Current Fixture Certificate');
  });

  it('fails the build when an expiry date is malformed', async () => {
    const site = await buildSite({
      'certifications/bad.yaml': 'name: Bad Fixture\nissuer: Fixture Board\nissued: 2020\nexpires: soon\n',
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/expires/);
  });
});

describe('skills', () => {
  it('shows skills as tags in four groups, in order, without years or levels', async () => {
    const skills = cvPart(await page(), 'Skills');
    const groups = skills.querySelectorAll('h4').map((h) => h.text.trim());

    expect(groups).toEqual(['Platform', 'Languages & frameworks', 'Integration', 'AI tooling']);
    const tags = items(skills);
    expect(tags).toEqual(expect.arrayContaining(['Kubernetes', 'Java', 'Quarkus', 'Apache Camel', 'GitHub Copilot']));
    expect(tags.filter((tag) => /\d+\s*(y|yrs|years)\b|level/i.test(tag))).toEqual([]);
  });

  it('reads groups and their skills from the data, in data order', async () => {
    const site = await buildSite({
      'skills/skills.yaml': 'groups:\n  - name: Looms\n    skills: [Jacquard, Punched cards]\n',
    });
    expect(site.ok, site.output).toBe(true);

    const skills = cvPart(await site.page(), 'Skills');
    expect(skills.querySelectorAll('h4').map((h) => h.text.trim())).toEqual(['Looms']);
    expect(items(skills)).toEqual(['Jacquard', 'Punched cards']);
  });
});
