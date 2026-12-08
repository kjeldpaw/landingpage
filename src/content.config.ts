/**
 * Content collections are discovered, not listed: every `src/collections/<name>.ts`
 * exports the `schema` of a collection called `<name>`, whose data lives in
 * `src/content/<name>/` as YAML files. Adding a collection means adding those
 * two things only; the loader is derived here from the file name.
 */
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { contentDir } from './lib/content-dir';

type Schema = Parameters<typeof defineCollection>[0]['schema'];

const modules = import.meta.glob<{ schema: Schema }>('./collections/*.ts', { eager: true });

export const collections = Object.fromEntries(
  Object.entries(modules).map(([path, { schema }]) => {
    const name = path.replace(/^.*\/(.+)\.ts$/, '$1');
    return [name, defineCollection({ loader: glob({ pattern: '*.yaml', base: contentDir(name) }), schema })];
  }),
);
