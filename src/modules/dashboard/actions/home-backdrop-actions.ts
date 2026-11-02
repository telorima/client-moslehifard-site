'use server';
/**
 * The one write to the `home_backdrop` singleton (prompt 46) — the front page's photograph
 * per theme. `about-actions.ts`'s shape exactly: re-authorize, re-validate, call a service,
 * purge on success. No 404 branch, because the service UPSERTS — the first save creates
 * row 1, and until then the front page shows the shipped files.
 */
import { z } from 'zod';
import { updateTag } from 'next/cache';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import { updateHomeBackdrop } from '@/common/services/home-backdrop-service';
import { readSession } from '@/common/services/session';
import { homeBackdropSubmissionSchema, toHomeBackdropColumns } from '../schemas/home-backdrop-form';

export async function updateHomeBackdropAction(input: unknown): Promise<ActionResult> {
  const session = await readSession();
  if (session.status !== 'valid') return { ok: false, status: 401 };

  const parsed = homeBackdropSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => updateHomeBackdrop(toHomeBackdropColumns(parsed.data)));
  if (!result.ok) return result;

  updateTag(CACHE_TAGS.homeBackdrop);
  return { ok: true, data: undefined };
}
