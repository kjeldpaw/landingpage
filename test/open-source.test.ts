import { describe, expect, it } from 'vitest';
import type { HTMLElement } from 'node-html-parser';
import { buildSite, page } from './site';

const REPO = 'https://github.com/quarkiverse/quarkus-reactive-messaging-nats-jetstream';

function openSource(html: HTMLElement): HTMLElement {
  const section = html
    .querySelectorAll('main > section')
    .find((el) => el.querySelector('h2')?.text.trim() === 'Open source');
  if (!section) throw new Error('No Open source section');
  return section;
}

describe('Open source', () => {
  it('features the Quarkus Messaging NATS JetStream extension and links to its repository', async () => {
    const section = openSource(await page());

    expect(section.text).toContain('Quarkus Messaging NATS JetStream');
    expect(section.text).toContain('Lead Developer');
    expect(section.querySelectorAll('a').map((a) => a.getAttribute('href'))).toContain(REPO);
  });

  it('reads the projects from the Open source data', async () => {
    const site = await buildSite({
      'open-source/quarkus-messaging-nats-jetstream.yaml': null,
      'open-source/analytical-engine.yaml': [
        'name: Analytical Engine Notes',
        'role: Author',
        'since: 1843-10',
        'description: Notes on the Analytical Engine.',
        'repository: https://github.com/example/analytical-engine',
        'tags: [mathematics]',
        '',
      ].join('\n'),
    });
    expect(site.ok, site.output).toBe(true);

    const section = openSource(await site.page());
    expect(section.text).toContain('Analytical Engine Notes');
    expect(section.text).not.toContain('NATS JetStream');
    expect(section.querySelectorAll('a').map((a) => a.getAttribute('href'))).toContain(
      'https://github.com/example/analytical-engine',
    );
  });

  it('fails the build when an Open source project has no repository URL', async () => {
    const site = await buildSite({
      'open-source/quarkus-messaging-nats-jetstream.yaml': [
        'name: Quarkus Messaging NATS JetStream',
        'role: Lead Developer',
        'since: 2024-01',
        'description: A Quarkus extension.',
        'tags: [quarkus]',
        '',
      ].join('\n'),
    });

    expect(site.ok).toBe(false);
    expect(site.output).toMatch(/repository/);
  });
});
