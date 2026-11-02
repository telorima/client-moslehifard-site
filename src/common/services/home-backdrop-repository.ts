// src/common/services/home-backdrop-repository.ts
/**
 * RING 2 — the `home_backdrop` singleton (prompt 46): the front page's photograph per theme.
 *
 * `./about-repository`'s shape exactly: the write is an UPSERT on `id`. No row is seeded —
 * the front page shows the shipped files until the first save — so a save writes row 1 if
 * it is not there, and the action has no 404 branch.
 */
import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { homeBackdrop } from './schema';
import {
  HOME_BACKDROP_ID,
  homeBackdropRowSchema,
  type HomeBackdropRow,
  type HomeBackdropWrite,
} from '@/common/schemas/home-backdrop';

/** `null` when nothing has been saved yet — never an error. */
export async function get(): Promise<HomeBackdropRow | null> {
  const [row] = await db
    .select()
    .from(homeBackdrop)
    .where(eq(homeBackdrop.id, HOME_BACKDROP_ID))
    .limit(1);
  return row ? homeBackdropRowSchema.parse(row) : null;
}

export async function upsert(input: HomeBackdropWrite): Promise<HomeBackdropRow> {
  const [row] = await db
    .insert(homeBackdrop)
    .values({ ...input, id: HOME_BACKDROP_ID })
    .onConflictDoUpdate({ target: homeBackdrop.id, set: { ...input, updatedAt: new Date() } })
    .returning();
  return homeBackdropRowSchema.parse(row);
}
