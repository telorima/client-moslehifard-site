// src/common/services/team-member-service.ts
/**
 * RING 3 — the team (prompt 23): what `/about` and the dashboard's "Team" area call to read
 * and write `team_members`.
 *
 * The shape of `fact-label-service.ts`: a cached public half above the divider, an uncached
 * dashboard half below it, and thin writes — the action authorizes, validates and purges,
 * the repository parses, and what is left here is where a new member goes and how a move is
 * planned.
 *
 * ─── CACHING ──────────────────────────────────────────────────────────────────────
 * `'use cache'` + `cacheLife('max')` + `cacheTag(CACHE_TAGS.team)` on the one public read.
 * The team changes when an editor saves and at no other moment, and every member write
 * purges the tag.
 */
import 'server-only';
import { cacheLife, cacheTag } from 'next/cache';
import type { Locale } from '@/common/schemas/locale';
import {
  toLocaleTeamMember,
  type TeamMember,
  type TeamMemberCreate,
  type TeamMemberRow,
} from '@/common/schemas/team-member';
import { planReorder } from '@/common/utils/reorder';
import * as teamMemberRepo from './team-member-repository';
import { UNSIZED_CACHE_LIFE, allSized, withImageSizes } from './image-sizes';
import { CACHE_TAGS } from './cache-tags';

/**
 * The visible members, in the order the dashboard gives them, in one language.
 *
 * Each photograph's size is read from its file, as the content services do for their
 * pictures (`withImageSizes`), inside this cached function — so a file is read once per
 * cache entry. The square frame on the page crops either way; the size is what the viewer's
 * first slide is proportioned from before the page copy has loaded.
 */
export async function getTeamMembers(locale: Locale): Promise<TeamMember[]> {
  'use cache';
  cacheTag(CACHE_TAGS.team);

  const rows = await teamMemberRepo.list();
  const members = await Promise.all(
    rows
      .filter(row => row.visible)
      .map(async row => {
        const member = toLocaleTeamMember(row, locale);
        const sized = await withImageSizes(
          { cover: member.image, gallery: [] },
          { gallery: false },
        );
        return { ...member, image: sized.cover };
      }),
  );
  // ~~`cacheLife('max')`~~ chosen AFTER sizing (prompt 40) — see `allSized`.
  if (allSized(members.map(member => member.image))) cacheLife('max');
  else cacheLife(UNSIZED_CACHE_LIFE);
  return members;
}

/* ═════════════════════════════════════════════════════════════════════════════════ *
 *  THE DASHBOARD HALF — bilingual and UNCACHED, for the reason every service here      *
 *  gives: an editor shown the member they just replaced cannot tell a stale cache from *
 *  a failed save, and will save again.                                                 *
 * ═════════════════════════════════════════════════════════════════════════════════ */

/** Every member, hidden ones included, in the order the dashboard lists them. */
export async function listTeamMemberRows(): Promise<TeamMemberRow[]> {
  return teamMemberRepo.list();
}

/** The editable half of a member — everything but the position and the visible flag. */
export type TeamMemberFields = Omit<TeamMemberCreate, 'sortOrder' | 'visible'>;

/**
 * Add a member, placed LAST and visible — the same choice `createFactLabel` makes: a list
 * with an authored order should not have its head displaced by the newest arrival.
 */
export async function createTeamMember(input: TeamMemberFields): Promise<TeamMemberRow> {
  const existing = await teamMemberRepo.list();
  const last = existing.length === 0 ? -1 : Math.max(...existing.map(row => row.sortOrder));
  return teamMemberRepo.create({ ...input, sortOrder: last + 1, visible: true });
}

/** `null` when the id is gone. */
export async function updateTeamMember(
  id: number,
  input: TeamMemberFields,
): Promise<TeamMemberRow | null> {
  return teamMemberRepo.update(id, input);
}

/** Take a member off `/about`, or put them back. `null` when the id is gone. */
export async function setTeamMemberVisible(
  id: number,
  visible: boolean,
): Promise<TeamMemberRow | null> {
  return teamMemberRepo.update(id, { visible });
}

/**
 * `false` when the id was already gone. Nothing else names a member, so unlike a fact label
 * there is no in-use refusal. The uploaded file is left on the volume, as every other
 * record's delete leaves it.
 */
export async function deleteTeamMember(id: number): Promise<boolean> {
  return teamMemberRepo.remove(id);
}

/**
 * Move one member to follow `afterId` (`null` = first). `planReorder` carries the reasoning
 * for the shape and for renumbering by position; `null` back is "nothing happened".
 */
export async function moveTeamMember(
  id: number,
  afterId: number | null,
): Promise<{ moved: TeamMemberRow } | null> {
  const plan = planReorder(await teamMemberRepo.list(), id, afterId);
  if (!plan) return null;

  await Promise.all(
    plan.writes.map(write => teamMemberRepo.update(write.row.id, { sortOrder: write.sortOrder })),
  );
  return { moved: plan.moved };
}
