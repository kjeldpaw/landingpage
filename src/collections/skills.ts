import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { contentDir } from '../lib/content-dir';

/**
 * Skills: one entry, `src/content/skills/skills.yaml`, read with
 * `getEntry('skills', 'skills')`. Groups and the skills in each render in file
 * order. Skills are plain names: no years or levels.
 */
export default defineCollection({
  loader: glob({ pattern: '*.yaml', base: contentDir('skills') }),
  schema: z.object({
    groups: z
      .array(
        z.object({
          name: z.string().min(1),
          skills: z.array(z.string().min(1)).min(1),
        }),
      )
      .min(1),
  }),
});
