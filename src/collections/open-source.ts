import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from '../lib/content-dir';

/**
 * Open source: projects Paw leads in public, outside any Position.
 * One file per project in `src/content/open-source/`, shown in the Open source section.
 */
export default defineCollection({
  loader: glob({ pattern: '*.yaml', base: contentDir('open-source') }),
  schema: z.object({
    name: z.string().min(1),
    role: z.string().min(1),
    /** Year and month the role began, e.g. `2024-01`. */
    since: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'since must be YYYY-MM'),
    description: z.string().min(1),
    repository: z.string().url(),
    tags: z.array(z.string().min(1)).default([]),
  }),
});
