import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from '../lib/content-dir';
import { period } from '../lib/period';

/**
 * Certifications and courses: one per file in `src/content/certifications/`.
 * `issued` and `expires` are a year (`2015`) or year-month (`2021-01`).
 * Entries whose `expires` has passed at build time are kept in the data but
 * left off the page, so an expired certification needs no hand edit.
 */
export default defineCollection({
  loader: glob({ pattern: '*.yaml', base: contentDir('certifications') }),
  schema: z.object({
    name: z.string().min(1),
    issuer: z.string().min(1),
    issued: period,
    expires: period.optional(),
  }),
});
