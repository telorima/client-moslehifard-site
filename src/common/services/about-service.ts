// src/common/services/about-service.ts
/**
 * RING 3 — the `about` singleton (prompt 35): what `/about` and the dashboard's "About" area
 * call. See `./project-service` for the caching and locale reasoning every service in this
 * ring follows.
 *
 * `getAbout` answers `null` while no row exists, and the PAGE then renders the catalog's
 * text and the shipped portrait — the fallback lives in `AboutScreen`, which holds the
 * catalog, not here.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import { toLocaleAbout, type About, type AboutRow, type AboutWrite } from '@/common/schemas/about';
import type { LocaleImage } from '@/common/schemas/image';
import type { Locale } from '@/common/schemas/locale';
import * as aboutRepo from './about-repository';
import { UNSIZED_CACHE_LIFE, allSized, withImageSizes } from './image-sizes';
import { CACHE_TAGS } from './cache-tags';

/**
 * The record in one language, or `null` when nothing has been saved.
 *
 * Each stored photograph's size is read from its file, as `getTeamMembers` does — the frames
 * on the page crop either way; the size is what the viewer's first slide is proportioned
 * from before the page copy has loaded.
 */
export async function getAbout(locale: Locale): Promise<About | null> {
  'use cache';
  cacheTag(CACHE_TAGS.about);

  const row = await aboutRepo.get();
  if (!row) {
    cacheLife('max');
    return null;
  }

  const record = toLocaleAbout(row, locale);
  const size = async (image: LocaleImage | null) =>
    (await withImageSizes({ cover: image, gallery: [] }, { gallery: false })).cover;
  const [portrait, cofounders] = await Promise.all([
    size(record.portrait),
    Promise.all(
      record.cofounders.map(async cofounder => ({
        ...cofounder,
        image: await size(cofounder.image),
      })),
    ),
  ]);
  // ~~`cacheLife('max')`~~ chosen AFTER sizing (prompt 40) — see `allSized`.
  if (allSized([portrait, ...cofounders.map(cofounder => cofounder.image)])) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return { ...record, portrait, cofounders };
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF — bilingual and uncached, for the reason every service here    *
 *  gives: an editor shown the value they just replaced cannot tell a stale cache from *
 *  a failed save.                                                                     *
 * ═════════════════════════════════════════════════════════════════════════════════ */

export async function getAboutRow(): Promise<AboutRow | null> {
  return aboutRepo.get();
}

/** Inserts row 1 on the first save, updates it after. */
export async function upsertAbout(input: AboutWrite): Promise<AboutRow> {
  return aboutRepo.upsert(input);
}
