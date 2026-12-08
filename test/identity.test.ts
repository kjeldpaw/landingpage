import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse, type HTMLElement } from 'node-html-parser';
import { DIST, page } from './site';

const ORIGIN = 'https://figge.dk';

/** The accessible name of an image-role SVG: aria-label, else its <title>. */
function accessibleName(svg: HTMLElement): string | undefined {
  return svg.getAttribute('aria-label') ?? svg.querySelector('title')?.text.trim();
}

interface Stylesheet {
  /** Absolute URL the CSS is served at (the page itself for inline styles). */
  url: URL;
  css: string;
}

/**
 * Every same-origin stylesheet the page applies: inline <style> blocks and
 * linked files. (Off-site stylesheets are caught by the third-party test.)
 */
async function stylesheets(html: HTMLElement): Promise<Stylesheet[]> {
  const inline = html.querySelectorAll('style').map((style) => ({ url: new URL(`${ORIGIN}/`), css: style.text }));
  const linked = await Promise.all(
    html
      .querySelectorAll('link[rel="stylesheet"]')
      .map((link) => new URL(link.getAttribute('href')!, `${ORIGIN}/`))
      .filter((url) => url.origin === ORIGIN)
      .map(async (url) => ({ url, css: await readFile(join(DIST, url.pathname), 'utf8') })),
  );
  return [...inline, ...linked];
}

/** URLs a stylesheet makes the browser fetch: url(...) and @import. */
function cssRequests({ url, css }: Stylesheet): URL[] {
  const refs = [...css.matchAll(/url\(\s*['"]?([^'")]+)['"]?\s*\)|@import\s+['"]([^'"]+)['"]/g)];
  return refs.map((m) => new URL(m[1] ?? m[2], url)).filter((u) => u.protocol !== 'data:');
}

/** URLs the page's markup makes the browser fetch. */
function htmlRequests(html: HTMLElement): URL[] {
  const urls = [
    ...html.querySelectorAll('link[href]').map((el) => el.getAttribute('href')!),
    ...html.querySelectorAll('[src]').map((el) => el.getAttribute('src')!),
    ...html
      .querySelectorAll('[srcset]')
      .flatMap((el) => el.getAttribute('srcset')!.split(',').map((c) => c.trim().split(/\s+/)[0])),
  ];
  return urls.map((u) => new URL(u, `${ORIGIN}/`)).filter((u) => u.protocol !== 'data:');
}

/** The bodies of every @media rule whose condition matches `condition`. */
function mediaBlocks(css: string, condition: RegExp): string[] {
  const blocks: string[] = [];
  for (const match of css.matchAll(/@media([^{]*)\{/g)) {
    if (!condition.test(match[1])) continue;
    let depth = 1;
    let i = match.index! + match[0].length;
    const start = i;
    for (; i < css.length && depth > 0; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
    }
    blocks.push(css.slice(start, i - 1));
  }
  return blocks;
}

/** The @font-face rules in the given stylesheets, by family, with their font URLs. */
function fontFaces(sheets: Stylesheet[]): { family: string; files: URL[] }[] {
  return sheets.flatMap((sheet) =>
    [...sheet.css.matchAll(/@font-face\s*{([^}]*)}/g)].map(([, body]) => ({
      family: /font-family:\s*['"]?([^;'"]+)/.exec(body)![1].trim(),
      files: cssRequests({ url: sheet.url, css: body }),
    })),
  );
}

describe('visual identity', () => {
  it('shows the Logo in the hero, named Figgé Consulting for assistive tech', async () => {
    const hero = (await page()).querySelector('body > header')!;
    const logo = hero.querySelectorAll('svg').find((svg) => svg.getAttribute('role') === 'img');

    expect(logo).toBeDefined();
    expect(accessibleName(logo!)).toBe('Figgé Consulting');
  });

  it('uses the Mark alone as the favicon, served from the site itself', async () => {
    const icon = (await page()).querySelector('link[rel~="icon"]');
    const href = icon?.getAttribute('href') ?? '';

    expect(href).toMatch(/^\/[^/]/);
    expect(icon?.getAttribute('type')).toBe('image/svg+xml');

    const favicon = parse(await readFile(join(DIST, href), 'utf8'));
    const svg = favicon.querySelector('svg')!;
    expect(accessibleName(svg)).toBe('Figgé Consulting');
    // The Mark is the square and cursor only: no wordmark.
    expect(svg.querySelector('text')).toBeNull();
  });

  it('serves Roboto Mono and the body sans-serif from the site itself', async () => {
    const faces = fontFaces(await stylesheets(await page()));
    const families = new Set(faces.map((f) => f.family));

    expect(families).toContain('Roboto Mono');
    expect(families).toContain('Inter');
    for (const { files } of faces) {
      expect(files.length).toBeGreaterThan(0);
      for (const file of files) {
        expect(file.origin).toBe(ORIGIN);
        await expect(readFile(join(DIST, file.pathname))).resolves.toBeTruthy();
      }
    }
  });

  it('blinks the hero cursor with CSS, and stops it when the visitor prefers reduced motion', async () => {
    const css = (await stylesheets(await page())).map((s) => s.css).join('\n');
    const reduced = mediaBlocks(css, /prefers-reduced-motion:\s*reduce/);

    expect(css).toMatch(/@keyframes\s/);
    expect(css).toMatch(/animation(-name)?:[^;}]*\S/);
    expect(reduced.join('\n')).toMatch(/animation(-name)?:\s*none/);
  });

  it('has light and dark themes that follow the system preference', async () => {
    const css = (await stylesheets(await page())).map((s) => s.css).join('\n');
    const dark = mediaBlocks(css, /prefers-color-scheme:\s*dark/).join('\n');

    expect(css).toMatch(/color-scheme:\s*light dark/);
    // The dark block supplies its own colours.
    expect(dark).toMatch(/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(/i);
  });

  it('requests nothing from third-party hosts', async () => {
    const html = await page();
    const sheets = await stylesheets(html);
    const requests = [...htmlRequests(html), ...sheets.flatMap(cssRequests)];

    expect(requests.length).toBeGreaterThan(0);
    expect(requests.filter((u) => u.origin !== ORIGIN).map(String)).toEqual([]);
  });
});
