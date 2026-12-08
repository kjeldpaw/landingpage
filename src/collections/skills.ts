import { z } from 'astro/zod';

/**
 * Skills: one entry, `src/content/skills/skills.yaml`, read with
 * `singleton('skills')`. Groups and the skills in each render in file
 * order. Skills are plain names: no years or levels.
 */
export const schema = z.object({
  groups: z
    .array(
      z.object({
        name: z.string().min(1),
        skills: z.array(z.string().min(1)).min(1),
      }),
    )
    .min(1),
});
