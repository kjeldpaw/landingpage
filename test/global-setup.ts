import { astroBuild } from './site';

/** Run the production build once, before any test reads `dist/`. */
export default async function setup() {
  const result = await astroBuild();
  if (!result.ok) {
    throw new Error(`Production build failed:\n${result.output}`);
  }
}
