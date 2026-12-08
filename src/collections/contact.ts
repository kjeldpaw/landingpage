import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from '../lib/content-dir';

/**
 * Contact: how to reach Figgé Consulting, shown in the Contact section.
 * One entry, `src/content/contact/contact.yaml`, read with `getEntry('contact', 'contact')`.
 * Deliberately has no field for a street address or Facebook: neither belongs on the site.
 */
export default defineCollection({
  loader: glob({ pattern: '*.yaml', base: contentDir('contact') }),
  schema: z
    .object({
      company: z.string().min(1),
      /** Danish company registration number: eight digits. */
      cvr: z.string().regex(/^\d{8}$/, 'cvr must be eight digits'),
      email: z.string().email(),
      linkedin: z.string().url(),
      github: z.string().url(),
    })
    .strict(),
});
