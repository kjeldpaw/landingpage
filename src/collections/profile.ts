import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from '../lib/content-dir';

/**
 * Profile: who Paw is, shown in the hero (and later the About section).
 * One entry, `src/content/profile/profile.yaml`, read with `getEntry('profile', 'profile')`.
 */
export default defineCollection({
  loader: glob({ pattern: '*.yaml', base: contentDir('profile') }),
  schema: z.object({
    name: z.string().min(1),
    headline: z.string().min(1),
  }),
});
