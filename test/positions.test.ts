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

  it('says "freelance" once on the Norlys 2019–2024 Position: "Consultant · freelance · via 7N"', async () => {
    const norlys = (await positions()).find((p) => start(p) === '2019-08' && /Norlys/.test(p.text))!;
    const line = norlys.querySelector('p')!.text.replace(/\s+/g, ' ');

    expect(line).toMatch(/^Consultant · freelance · via 7N · Aug 2019 – Dec 2024$/);
  });

  it('shows the Projects of Positions from 2016 onward, by descriptive name', async () => {
    const projectNames = (await positions())
      .filter((p) => start(p)! >= '2016')
      .map((p) => [p.querySelector('h3')!.text.trim(), p.querySelectorAll('h4').map((h) => h.text.trim())]);

    expect(projectNames).toEqual([
      ['Norlys', []],
      ['JYSK', ['Payment services', 'Order management service']],
      ['Lund&Bendsen A/S', ['Coupa–Microsoft Dynamics integration for ISS']],
      ['Norlys', ['NextGen provisioning platform']],
      ['SOS International', ['Integration platform on Red Hat OpenShift']],
      [
        'Miracle A/S',
        [
          'Roadside-assistance integrations on OpenShift (SOS International)',
          'Digital asset manager and leaflet application for Salling Group',
        ],
      ],
      ['Systematic', ['Library data migration to Cicero']],
    ]);
  });

  it('shows a Project’s description and technology tags', async () => {
    const nextGen = (await positions())
      .flatMap((p) => p.querySelectorAll('h4'))
      .find((h) => h.text.includes('NextGen provisioning platform'))!.parentNode!;

    expect(nextGen.text).toContain('New provisioning platform for service providers.');
    expect(nextGen.querySelectorAll('li').map((tag) => tag.text.trim())).toEqual(
      expect.arrayContaining(['Java', 'Quarkus', 'Spring Boot', 'OpenShift']),
    );
  });

  it('shows the summary of a recent Position without Projects', async () => {
    const [current] = await positions();

    expect(current.text).toContain('Platform Engineer');
    expect(current.text).toContain('Red Hat OpenShift container platform');
  });

  it('folds Earlier roles (before 2016) into one closed disclosure element', async () => {
    const all = await positions();
    const earlier = all.filter((p) => start(p)! < '2016');
    const recent = all.filter((p) => start(p)! >= '2016');

    expect(earlier.map((p) => p.querySelector('h3')?.text.trim() ?? p.text)).toEqual([
      expect.stringContaining('Miracle A/S'),
      expect.stringContaining('Tieto'),
      expect.stringContaining('Cyber Com Consulting A/S'),
      expect.stringContaining('Zellsoft A/S'),
      expect.stringContaining('CMG A/S'),
      expect.stringContaining('Itera Denmark / 3Enigheden Net Solutions ApS'),
      expect.stringContaining('Politiken A/S'),
    ]);

    const disclosures = new Set(earlier.map((p) => p.closest('details')));
    expect(disclosures.size).toBe(1);
    const [disclosure] = disclosures;
    expect(disclosure).not.toBeNull();
    expect(disclosure!.hasAttribute('open')).toBe(false);
    expect(disclosure!.querySelector('summary')?.text).toContain('Earlier roles');

    expect(recent.every((p) => p.closest('details') === null)).toBe(true);
  });

  it('shows Earlier roles as one-line entries without Projects', async () => {
    const earlier = (await positions()).filter((p) => start(p)! < '2016');
    const tieto = earlier.find((p) => p.text.includes('Tieto'))!;

    expect(earlier.every((p) => p.querySelectorAll('h4, ul, p').length === 0)).toBe(true);
    expect(tieto.text).toContain('Senior Software Developer');
    expect(tieto.querySelectorAll('time').map((t) => t.getAttribute('datetime'))).toEqual(['2006-06', '2011-07']);
  });

  it('shows years only on Earlier roles, e.g. "Developer · 1997 – 1999"', async () => {
    const earlier = (await positions()).filter((p) => start(p)! < '2016');
    const politiken = earlier.find((p) => p.text.includes('Politiken'))!;

    expect(politiken.text.replace(/\s+/g, ' ')).toMatch(/Developer · 1997 – 1999$/);
  });

  it('shows a single year on an Earlier role that starts and ends in the same year, e.g. "Consultant · 2001"', async () => {
    const earlier = (await positions()).filter((p) => start(p)! < '2016');
    const cmg = earlier.find((p) => p.text.includes('CMG'))!;

    expect(cmg.text.replace(/\s+/g, ' ').trim()).toMatch(/Consultant · 2001$/);
  });

  it('gives every technology tag list on the CV an accessible name', async () => {
    const cv = (await page()).querySelector('#cv')!.closest('section')!;
    const nextGen = cv.querySelectorAll('h4').find((h) => h.text.includes('NextGen provisioning platform'))!.parentNode!;
    const tagLists = nextGen.querySelectorAll('ul');

    expect(tagLists.length).toBeGreaterThan(0);
    expect(tagLists.map((list) => list.getAttribute('aria-label'))).toEqual(tagLists.map(() => 'Technologies'));
  });

  it('never shows Figgé Consulting as a Position', async () => {
    const companies = (await positions()).map((p) => p.querySelector('h3')?.text ?? p.text);

    expect(companies.length).toBeGreaterThan(0);
    expect(companies.filter((c) => /Figg[éeè] Consulting/i.test(c))).toEqual([]);
  });

  it('fails the build when Figgé Consulting is added as a Position', async () => {
    const site = await buildSite({
      'positions/2019-08-figge-consulting.yaml':
        'company: Figgé Consulting\ntitle: Freelance Consultant\nstart: "2019-08"\n',
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/Figgé Consulting is never a Position/);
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
