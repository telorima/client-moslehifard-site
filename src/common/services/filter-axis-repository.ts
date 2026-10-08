// src/common/services/filter-axis-repository.ts
/**
 * RING 2 — the `filter_axes` table (prompt 24), and the ONE place an axis row is validated.
 *
 * Shaped exactly like `taxonomy-repository.ts`: ring 1 and this resource's contracts, a parse
 * on every row out, nothing sideways or upward. Every read orders by `sort_order`, then `id`
 * — the tiebreak that file explains, because a freshly created axis starts on the column's
 * default and ties are normal until the first drag.
 */
import 'server-only';
import { and, asc, eq } from 'drizzle-orm';
import { db } from './db';
import { filterAxes, taxonomyTerms } from './schema';
import {
  filterAxisRowSchema,
  type FilterAxisCreate,
  type FilterAxisRow,
  type FilterAxisUpdate,
} from '@/common/schemas/filter-axis';
import type { TaxonomySubject } from '@/common/schemas/taxonomy';

/** One subject's axes, hidden ones included, in rail order. */
export async function listBySubject(subject: TaxonomySubject): Promise<FilterAxisRow[]> {
  const rows = await db
    .select()
    .from(filterAxes)
    .where(eq(filterAxes.subject, subject))
    .orderBy(asc(filterAxes.sortOrder), asc(filterAxes.id));
  return rows.map(row => filterAxisRowSchema.parse(row));
}

/** `null` for an id that is not there — a concurrent delete, not an error. */
export async function byId(id: number): Promise<FilterAxisRow | null> {
  const [row] = await db.select().from(filterAxes).where(eq(filterAxes.id, id)).limit(1);
  return row ? filterAxisRowSchema.parse(row) : null;
}

/**
 * Insert one axis. A duplicate `(subject, key)` is refused by the unique index and the throw
 * is left to propagate: the service checks first so the editor gets a message on the field,
 * and this is the backstop for the race between that check and this insert.
 */
export async function create(input: FilterAxisCreate): Promise<FilterAxisRow> {
  const [row] = await db.insert(filterAxes).values(input).returning();
  return filterAxisRowSchema.parse(row);
}

/** Re-stamps `updatedAt`; the column's default only applies at INSERT. */
export async function update(id: number, input: FilterAxisUpdate): Promise<FilterAxisRow | null> {
  const [row] = await db
    .update(filterAxes)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(filterAxes.id, id))
    .returning();
  return row ? filterAxisRowSchema.parse(row) : null;
}

/**
 * Delete an axis AND its terms, in one batch.
 *
 * The terms go with it because they mean nothing without it, and because leaving them would
 * make a later axis created with the same key inherit a list of options nobody chose — the
 * unique index on `(subject, axis, value)` would even refuse re-adding one of them. One
 * `batch`, so the two deletes land together or not at all. The service has already refused
 * the delete if any record carries a value on the axis.
 *
 * `true` if the axis was deleted, `false` if it was already gone.
 */
export async function removeWithTerms(axis: FilterAxisRow): Promise<boolean> {
  const [removed] = await db.batch([
    db.delete(filterAxes).where(eq(filterAxes.id, axis.id)).returning({ id: filterAxes.id }),
    db
      .delete(taxonomyTerms)
      .where(and(eq(taxonomyTerms.subject, axis.subject), eq(taxonomyTerms.axis, axis.key))),
  ]);
  return removed.length > 0;
}
