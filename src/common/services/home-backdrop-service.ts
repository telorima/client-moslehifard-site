// src/common/services/home-backdrop-service.ts
/**
 * RING 3 — the `home_backdrop` singleton (prompt 46): what the front page and the
 * "Front page background" section of `/dashboard/index-cards` call. See `./project-service`
 * for the caching reasoning every service in this ring follows.
 *
 * `getHomeBackdrop` answers both paths `null` while no row exists, and the PAGE then shows
 * the shipped files — the fallback choice lives beside `HomeBackdrop` (`backdropSources`),
 * which owns the shipped paths, not here.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import {
  toHomeBackdropImages,
  type HomeBackdropImages,
  type HomeBackdropRow,
  type HomeBackdropWrite,
} from '@/common/schemas/home-backdrop';
import * as homeBackdropRepo from './home-backdrop-repository';
import { CACHE_TAGS } from './cache-tags';

/** The two stored paths, each `null` for its shipped file. */
export async function getHomeBackdrop(): Promise<HomeBackdropImages> {
  'use cache';
  cacheLife('max');
  cacheTag(CACHE_TAGS.homeBackdrop);
  return toHomeBackdropImages(await homeBackdropRepo.get());
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF — uncached, for the reason every service here gives: an editor *
 *  shown the value they just replaced cannot tell a stale cache from a failed save.  *
 * ═════════════════════════════════════════════════════════════════════════════════ */

export async function getHomeBackdropRow(): Promise<HomeBackdropRow | null> {
  return homeBackdropRepo.get();
}

/** Inserts row 1 on the first save, updates it after. */
export async function updateHomeBackdrop(input: HomeBackdropWrite): Promise<HomeBackdropRow> {
  return homeBackdropRepo.upsert(input);
}
