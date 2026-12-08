import { z } from 'astro/zod';

/**
 * Contact: how to reach Figgé Consulting, shown in the Contact section.
 * One entry, `src/content/contact/contact.yaml`, read with `singleton('contact')`.
 * Deliberately has no field for a street address or Facebook: neither belongs on the site.
 */
export const schema = z
  .object({
    company: z.string().min(1),
    /** Danish company registration number: eight digits. */
    cvr: z.string().regex(/^\d{8}$/, 'cvr must be eight digits'),
    email: z.string().email(),
    linkedin: z.string().url(),
    github: z.string().url(),
  })
  .strict();
