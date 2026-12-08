import { z } from 'astro/zod';
import { month } from '../lib/period';

/**
 * Open source: projects Paw leads in public, outside any Position.
 * One file per project in `src/content/open-source/`, shown in the Open source section.
 */
export const schema = z.object({
  name: z.string().min(1),
  role: z.string().min(1),
  /** Year and month the role began, e.g. `2024-01`. */
  since: month,
  description: z.string().min(1),
  repository: z.string().url(),
  tags: z.array(z.string().min(1)).default([]),
});
