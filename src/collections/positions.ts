import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from '../lib/content-dir';

/**
 * Positions: the rows of the CV timeline, one YAML file per Position in
 * `src/content/positions/`. LinkedIn decides company, title and dates; see
 * GLOSSARY.md and ADR 0001. Figgé Consulting is never a Position.
 */

/** A month, written `YYYY-MM` (quote it in YAML: `start: '2019-08'`). */
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Expected a month as YYYY-MM');

/** Agencies a freelance Position can be contracted through. Add new ones here. */
const intermediary = z.enum(['7N']);

const project = z.object({
  /** A descriptive name, never an internal codename. */
  name: z.string().min(1),
  role: z.string().min(1).optional(),
  start: month,
  /** Omitted while the Project is ongoing. */
  end: month.optional(),
  description: z.string().min(1),
  tags: z.array(z.string().min(1)).default([]),
});

export default defineCollection({
  loader: glob({ pattern: '*.yaml', base: contentDir('positions') }),
  schema: z
    .object({
      company: z
        .string()
        .min(1)
        .refine((name) => !/^Figg[éeè] Consulting/i.test(name), {
          message: 'Figgé Consulting is never a Position',
        }),
      title: z.string().min(1),
      start: month,
      /** Omitted while the Position is ongoing. */
      end: month.optional(),
      location: z.string().min(1).optional(),
      intermediary: intermediary.optional(),
      freelance: z.boolean().default(false),
      partTime: z.boolean().default(false),
      summary: z.string().min(1).optional(),
      tags: z.array(z.string().min(1)).default([]),
      projects: z.array(project).default([]),
    })
    .refine((p) => !p.end || p.end >= p.start, { message: 'A Position cannot end before it starts', path: ['end'] }),
});
