import { z } from 'astro/zod';
import { compareNewestFirst, period } from '../lib/period';

/**
 * Education: one degree per file in `src/content/education/`, shown newest first.
 */
export const schema = z
  .object({
    degree: z.string().min(1),
    institution: z.string().min(1),
    /** A year (`2008`) or year-month (`2008-09`). */
    start: period,
    end: period,
  })
  .refine((e) => compareNewestFirst(e.start, e.end) >= 0, {
    message: 'start must not be after end',
    path: ['end'],
  });
