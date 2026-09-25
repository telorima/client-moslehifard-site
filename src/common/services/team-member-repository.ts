// src/common/services/team-member-repository.ts
/**
 * RING 2 — the `team_members` table (prompt 23), and the ONE place a member row is validated.
 *
 * Shaped exactly like `fact-label-repository.ts`: ring 1 below it, this resource's contracts
 * beside it, every row parsed on the way out.
 *
 * Ordered by `sort_order`, then `id` — every member starts at the column default of 0 until
 * the service places it, and the tiebreak keeps two equal positions in a stable order.
 */
import 'server-only';
import { asc, eq } from 'drizzle-orm';
import { db } from './db';
import { teamMembers } from './schema';
import {
  teamMemberRowSchema,
  type TeamMemberCreate,
  type TeamMemberRow,
  type TeamMemberUpdate,
} from '@/common/schemas/team-member';

/** Every member, hidden ones included. A handful of rows; nothing to paginate. */
export async function list(): Promise<TeamMemberRow[]> {
  const rows = await db
    .select()
    .from(teamMembers)
    .orderBy(asc(teamMembers.sortOrder), asc(teamMembers.id));
  return rows.map(row => teamMemberRowSchema.parse(row));
}

/** `null` for an id that is not there — a concurrent delete, not an error. */
export async function byId(id: number): Promise<TeamMemberRow | null> {
  const [row] = await db.select().from(teamMembers).where(eq(teamMembers.id, id)).limit(1);
  return row ? teamMemberRowSchema.parse(row) : null;
}

export async function create(input: TeamMemberCreate): Promise<TeamMemberRow> {
  const [row] = await db.insert(teamMembers).values(input).returning();
  return teamMemberRowSchema.parse(row);
}

/** Re-stamps `updatedAt`; the column's default only applies at INSERT. */
export async function update(id: number, input: TeamMemberUpdate): Promise<TeamMemberRow | null> {
  const [row] = await db
    .update(teamMembers)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(teamMembers.id, id))
    .returning();
  return row ? teamMemberRowSchema.parse(row) : null;
}

/** `true` if a row was deleted, `false` if the id was already gone. */
export async function remove(id: number): Promise<boolean> {
  const rows = await db
    .delete(teamMembers)
    .where(eq(teamMembers.id, id))
    .returning({ id: teamMembers.id });
  return rows.length > 0;
}
