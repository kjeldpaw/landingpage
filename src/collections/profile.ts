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
  schema: ({ image }) =>
    z.object({
      name: z.string().min(1),
      headline: z.string().min(1),
      /** Availability: a month, `YYYY-MM`. Empty or absent hides the line. */
      availability: z
        .string()
        .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'availability must be a month, YYYY-MM')
        .nullish(),
      /** Portrait: a photo next to the YAML file, optimised at build time. */
      /** About: short paragraphs of plain text, in order. */
      about: z.array(z.string().min(1)).min(1),
      /**
       * Set while the About text is a draft awaiting Paw's approval. Not
       * rendered; the cutover (#40) removes it once Paw has approved the text.
       */
      aboutPendingReview: z.boolean().optional(),
      portrait: z.object({
        src: image(),
        alt: z.string().min(1),
      }),
    }),
});
