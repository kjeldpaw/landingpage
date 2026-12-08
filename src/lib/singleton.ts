import { getEntry, type CollectionEntry, type CollectionKey } from 'astro:content';

/**
 * The data of a collection that holds exactly one entry, named after the
 * collection (e.g. `src/content/profile/profile.yaml`). Fails the build when
 * the file is missing.
 */
export async function singleton<C extends CollectionKey>(collection: C): Promise<CollectionEntry<C>['data']> {
  const entry = await getEntry(collection, collection as string);
  if (!entry) throw new Error(`Missing ${collection}: src/content/${collection}/${collection}.yaml`);
  return entry.data as CollectionEntry<C>['data'];
}
