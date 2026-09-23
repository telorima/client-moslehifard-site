// src/common/utils/static-params.ts
/**
 * `generateStaticParams` for a `[locale]/<collection>/[slug]` route that stays buildable
 * when the collection is EMPTY.
 *
 * With `cacheComponents: true`, Next 16 fails the whole build if any `generateStaticParams`
 * returns zero results. The detail routes read their slugs from the database, so clearing a
 * table (the studio did, to bulk-import its real archive) made every later build fail.
 *
 * An empty list is therefore answered with ONE placeholder slug per locale. It matches no
 * row, so the page runs its own `notFound()` at build time and nothing is published under
 * it. Real slugs are unaffected: `dynamicParams` stays `true`, so a record created after the
 * build renders on first request exactly as before.
 */
import { localeValues, type Locale } from '@/common/schemas/locale';

/** Never a valid record slug: slugs match `^[a-z0-9]+(?:-[a-z0-9]+)*$`, so `_` cannot occur. */
export const EMPTY_COLLECTION_SLUG = '__empty__';

export function localeSlugParams(slugs: readonly string[]): { locale: Locale; slug: string }[] {
  const list = slugs.length > 0 ? slugs : [EMPTY_COLLECTION_SLUG];
  return localeValues.flatMap(locale => list.map(slug => ({ locale, slug })));
}
