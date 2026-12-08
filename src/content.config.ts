/**
 * Content collections are discovered, not listed: every `src/collections/<name>.ts`
 * default-exports a collection called `<name>`, whose data lives in
 * `src/content/<name>/`. Adding a collection means adding those two things only.
 */
import type { defineCollection } from 'astro:content';

type Collection = ReturnType<typeof defineCollection>;

const modules = import.meta.glob<{ default: Collection }>('./collections/*.ts', { eager: true });

export const collections = Object.fromEntries(
  Object.entries(modules).map(([path, module]) => [
    path.replace(/^.*\/(.+)\.ts$/, '$1'),
    module.default,
  ]),
);
