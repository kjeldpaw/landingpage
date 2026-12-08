// @ts-check
import { defineConfig } from 'astro/config';

// FIGGE_OUT_DIR and FIGGE_CACHE_DIR let the test harness build fixture
// content into a throwaway directory (see test/site.ts).
export default defineConfig({
  site: 'https://figge.dk',
  outDir: process.env.FIGGE_OUT_DIR ?? './dist',
  cacheDir: process.env.FIGGE_CACHE_DIR ?? './node_modules/.astro',
  // Pin the tsconfig so Vite never walks up into a parent directory's one.
  vite: { tsconfig: './tsconfig.json' },
});
