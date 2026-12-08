import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from '../lib/content-dir';

/**
 * Education: one degree per file in `src/content/education/`, shown newest first.
 */
export default defineCollection({
  loader: glob({ pattern: '*.yaml', base: contentDir('education') }),
  schema: z
    .object({
      degree: z.string().min(1),
      institution: z.string().min(1),
      start: z.number().int(),
      end: z.number().int(),
    })
    .refine((e) => e.start <= e.end, { message: 'start must not be after end', path: ['end'] }),
});
