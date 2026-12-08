import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Pin the tsconfig so Vite never walks up into a parent directory's one.
  tsconfig: './tsconfig.json',
  test: {
    include: ['test/**/*.test.ts'],
    globalSetup: ['test/global-setup.ts'],
    // Fixture builds all write the project's `.astro/` directory, so test
    // files run one at a time to keep those builds from racing.
    fileParallelism: false,
    // Fixture builds run a full `astro build`; give them room.
    testTimeout: 120_000,
    hookTimeout: 120_000,
  },
});
