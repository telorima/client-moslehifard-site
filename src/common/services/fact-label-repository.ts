// src/common/services/fact-label-repository.ts
/**
 * RING 2 — the `fact_labels` table (prompt 21), and the ONE place a label row is validated.
 *
 * Shaped exactly like `taxonomy-repository.ts`: ring 1 below it, this resource's contracts
 * beside it, every row parsed on the way out, nothing sideways or upward.
 *
 * Ordered by `sort_order`, then `id`. The tiebreak matters for the reason that file gives:
 * every label starts at the column default of 0, so two labels created before anything is
 * dragged share a position and SQLite may return them either way round.
 */
import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { db } from './db';
import { factLabels } from './schema';
import {
  factLabelRowSchema,
  type FactLabelCreate,
  type FactLabelRow,
  type FactLabelUpdate,
} from '@/common/schemas/fact-label';

/** Every label, hidden ones included. A handful of rows; nothing to paginate. */
export async function list(): Promise<FactLabelRow[]> {
  const rows = await db
    .select()
    .from(factLabels)
    .orderBy(asc(factLabels.sortOrder), asc(factLabels.id));
  return rows.map(row => factLabelRowSchema.parse(row));
}

/** `null` for an id that is not there — a concurrent delete, not an error. */
export async function byId(id: number): Promise<FactLabelRow | null> {
  const [row] = await db.select().from(factLabels).where(eq(factLabels.id, id)).limit(1);
  return row ? factLabelRowSchema.parse(row) : null;
}

/**
 * Insert one label. A duplicate text is refused by the unique indexes and the rejection is
 * left to propagate: the service checks first so the editor gets a field message, and this
 * throw is the backstop for the race between that check and the insert.
 */
export async function create(input: FactLabelCreate): Promise<FactLabelRow> {
  const [row] = await db.insert(factLabels).values(input).returning();
  return factLabelRowSchema.parse(row);
}

/** Re-stamps `updatedAt`; the column's default only applies at INSERT. */
export async function update(id: number, input: FactLabelUpdate): Promise<FactLabelRow | null> {
  const [row] = await db
    .update(factLabels)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(factLabels.id, id))
    .returning();
  return row ? factLabelRowSchema.parse(row) : null;
}

/** `true` if a row was deleted, `false` if the id was already gone. */
export async function remove(id: number): Promise<boolean> {
  const rows = await db
    .delete(factLabels)
    .where(eq(factLabels.id, id))
    .returning({ id: factLabels.id });
  return rows.length > 0;
}
