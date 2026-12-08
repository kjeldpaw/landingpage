/**
 * Where a collection's data files live: `src/content/<collection>/`.
 *
 * FIGGE_CONTENT_DIR points the whole build at another content directory, which
 * the test harness uses to build fixture content (see test/site.ts).
 */
export function contentDir(collection: string): string {
  const root = process.env.FIGGE_CONTENT_DIR ?? './src/content';
  return `${root}/${collection}`;
}
