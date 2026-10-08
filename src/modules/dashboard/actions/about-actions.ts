'use server';
/**
 * The one write to the `about` singleton (prompt 35) — everything on `/about` but the team.
 * The shape of `contact-actions.ts`: re-authorize, re-validate, call a service, purge on
 * success. One difference, `index-card-actions.ts`'s: no 404 branch, because the service
 * UPSERTS — the first save creates row 1, and until then `/about` renders the catalog.
 */
import { z } from 'zod';
import { updateTag } from 'next/cache';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import { upsertAbout } from '@/common/services/about-service';
import { readSession } from '@/common/services/session';
import { aboutSubmissionSchema, toAboutColumns } from '../schemas/about-form';

export async function updateAboutAction(input: unknown): Promise<ActionResult> {
  const session = await readSession();
  if (session.status !== 'valid') return { ok: false, status: 401 };

  const parsed = aboutSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => upsertAbout(toAboutColumns(parsed.data)));
  if (!result.ok) return result;

  updateTag(CACHE_TAGS.about);
  return { ok: true, data: undefined };
}
