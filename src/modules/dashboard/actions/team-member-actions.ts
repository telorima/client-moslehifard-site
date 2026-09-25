// src/modules/dashboard/actions/team-member-actions.ts
'use server';
/**
 * Every write to `team_members` (prompt 23). Five actions, the shape `fact-label-actions.ts`
 * states clause for clause:
 *
 *  1. `readSession()` FIRST, before any parse.
 *  2. Re-validate against a `strictObject` submission schema; 422 with `fieldErrors`.
 *  3. Call a SERVICE through `toActionResult`.
 *  4. Purge `team`, from `cache-tags.ts`, on success only.
 *
 * ─── WHAT IS DIFFERENT: A REORDER PURGES TOO ──────────────────────────────────────
 * A fact label's order is the dashboard's own, so its move purges nothing public. The team's
 * order IS the order `/about` shows, so every write here — the move included — purges the
 * one tag. Nothing else reads the table, so nothing else is purged.
 *
 * `requireSession` is not exported: every export from a `'use server'` file is a public
 * endpoint.
 */
import { z } from 'zod';
import { updateTag } from 'next/cache';
import { CACHE_TAGS } from '@/common/services/cache-tags';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import {
  createTeamMember,
  deleteTeamMember,
  moveTeamMember,
  setTeamMemberVisible,
  updateTeamMember,
} from '@/common/services/team-member-service';
import { readSession } from '@/common/services/session';
import {
  teamMemberCreateSubmissionSchema,
  teamMemberUpdateSubmissionSchema,
  teamMemberVisibilitySubmissionSchema,
} from '../schemas/team-member-form';
import { reorderSubmissionSchema } from '../schemas/reorder';

async function requireSession(): Promise<{ ok: false; status: number } | null> {
  const session = await readSession();
  return session.status === 'valid' ? null : { ok: false, status: 401 };
}

/** Add a member, last in the list and visible. */
export async function createTeamMemberAction(
  input: unknown,
): Promise<ActionResult<{ id: number }>> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = teamMemberCreateSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => createTeamMember(parsed.data));
  if (!result.ok) return result;

  updateTag(CACHE_TAGS.team);
  return { ok: true, data: { id: result.data.id } };
}

/** Edit a member's names, role and photograph. 404 when the id is gone. */
export async function updateTeamMemberAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = teamMemberUpdateSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const { id, ...fields } = parsed.data;
  const result = await toActionResult(() => updateTeamMember(id, fields));
  if (!result.ok) return result;
  if (result.data === null) return { ok: false, status: 404 };

  updateTag(CACHE_TAGS.team);
  return { ok: true, data: undefined };
}

/**
 * Take a member off `/about`, or put them back. Its own action, sending an intent, for the
 * reason `setFactLabelVisibilityAction` gives: folded into the edit it would post the names
 * too and clobber an edit made in another tab.
 */
export async function setTeamMemberVisibilityAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = teamMemberVisibilitySubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() =>
    setTeamMemberVisible(parsed.data.id, parsed.data.visible),
  );
  if (!result.ok) return result;
  if (result.data === null) return { ok: false, status: 404 };

  updateTag(CACHE_TAGS.team);
  return { ok: true, data: undefined };
}

/** Delete a member. Nothing else names one, so there is no in-use refusal. */
export async function deleteTeamMemberAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = z.number().int().positive().safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => deleteTeamMember(parsed.data));
  if (!result.ok) return result;
  if (!result.data) return { ok: false, status: 404 };

  updateTag(CACHE_TAGS.team);
  return { ok: true, data: undefined };
}

/**
 * Move one member to follow another (`afterId`, `null` = first) — the intent-not-an-order
 * shape every list here uses. A no-op answers success and purges nothing; a real move purges
 * `team`, because the order is the page's (see the header).
 */
export async function moveTeamMemberAction(input: unknown): Promise<ActionResult> {
  const denied = await requireSession();
  if (denied) return denied;

  const parsed = reorderSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await toActionResult(() => moveTeamMember(parsed.data.id, parsed.data.afterId));
  if (!result.ok) return result;
  if (result.data === null) return { ok: true, data: undefined };

  updateTag(CACHE_TAGS.team);
  return { ok: true, data: undefined };
}
