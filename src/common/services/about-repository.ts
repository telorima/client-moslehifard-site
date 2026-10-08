// src/common/services/about-repository.ts
/**
 * RING 2 — the `about` singleton (prompt 35): the editable CONTENT of `/about`.
 *
 * The shape of `./contact-repository`, with one difference borrowed from
 * `./index-card-repository`: the write is an UPSERT. No row is seeded — `/about` renders the
 * message catalog until the first save — so a save writes row 1 if it is not there, and an
 * editor never meets a 404 they cannot act on.
 */
import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from './db';
import { about } from './schema';
import { ABOUT_ID, aboutRowSchema, type AboutRow, type AboutWrite } from '@/common/schemas/about';

type AboutInsert = typeof about.$inferInsert;

/** The two JSON columns. Every other field is a plain value. */
function toRow(input: AboutWrite): AboutInsert {
  return {
    ...input,
    cofoundersEn: JSON.stringify(input.cofoundersEn),
    cofoundersFa: JSON.stringify(input.cofoundersFa),
  };
}

/** `null` when nothing has been saved yet — never an error. */
export async function get(): Promise<AboutRow | null> {
  const [row] = await db.select().from(about).where(eq(about.id, ABOUT_ID)).limit(1);
  return row ? aboutRowSchema.parse(row) : null;
}

export async function upsert(input: AboutWrite): Promise<AboutRow> {
  const values = toRow(input);
  const [row] = await db
    .insert(about)
    .values({ ...values, id: ABOUT_ID })
    .onConflictDoUpdate({ target: about.id, set: { ...values, updatedAt: new Date() } })
    .returning();
  return aboutRowSchema.parse(row);
}
