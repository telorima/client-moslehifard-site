// src/modules/dashboard/api/import-api.ts
/**
 * The JSON surface the bulk importer (`scripts/bulk-import/`) talks to.
 *
 * The dashboard writes through Server Actions, and a Server Action is only callable by the
 * client bundle that knows its id — a script on another machine cannot reach one. These
 * handlers are that script's way in, and they reuse every rule the actions apply rather
 * than restating them:
 *
 *  - THE SESSION FIRST, before a byte of the body is read — the same argument
 *    `/api/uploads` makes, because `src/proxy.ts` never runs in front of `api`.
 *  - THE SAME WRITE SCHEMA (`projectSubmissionSchema`), THE SAME TAXONOMY CHECK
 *    (`checkTaxonomy`) and — since prompt 21 — THE SAME FACT-LABEL CHECK
 *    (`checkFactLabels`) as `createProjectAction`, so a body this endpoint accepts is exactly
 *    a body the dashboard form could have saved.
 *  - THE `ActionResult` ENVELOPE, with the HTTP status matching it.
 *
 * ─── `revalidateTag(…, { expire: 0 })`, NOT `updateTag` ──────────────────────────
 * `updateTag` throws outside a Server Action. `{ expire: 0 }` is the route-handler form of
 * the same thing: the tag expires now instead of serving stale while it refreshes.
 */
import 'server-only';
import { z } from 'zod';
import { revalidateTag } from 'next/cache';
import { CACHE_TAGS, projectTag } from '@/common/services/cache-tags';
import { toActionResult, type ActionResult } from '@/common/services/action-result';
import { createProject, getProjectRow, listProjectRows } from '@/common/services/project-service';
import { listTaxonomyRows } from '@/common/services/taxonomy-service';
import { listFactLabelRows } from '@/common/services/fact-label-service';
import { listFilterAxisRows } from '@/common/services/filter-axis-service';
import { taxonomySubjectEnum } from '@/common/schemas/taxonomy';
import { createSession, readSession, verifyAdminPassword } from '@/common/services/session';
import { checkFilters } from '../lib/taxonomy-guard';
import { checkFactLabels } from '../lib/fact-label-guard';
import { canAttemptLogin, clearLoginFailures, recordLoginFailure } from '../lib/login-rate-limit';
import { projectSubmissionSchema, toProjectColumns } from '../schemas/project-form';

/** A JSON body larger than this is refused before it is parsed. A project is a few KB. */
const MAX_JSON_BYTES = 256 * 1024;

/**
 * One place the envelope is spelled. A failed result's `status` can be `0` — "the write
 * never reached the database" in `toActionResult`'s vocabulary — which is not a legal HTTP
 * status, so it goes out as a 500 with the envelope still saying 0.
 */
function answer<T>(result: ActionResult<T>, status?: number): Response {
  const http = status ?? (result.ok ? 200 : result.status);
  return Response.json(result, { status: http >= 200 && http <= 599 ? http : 500 });
}

async function isAuthorized(): Promise<boolean> {
  return (await readSession()).status === 'valid';
}

/** `null` when the body is too large or not JSON — both answered as a 422 by the caller. */
async function readJson(request: Request): Promise<unknown> {
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_JSON_BYTES) return null;
  const text = await request.text();
  if (text.length > MAX_JSON_BYTES) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

const invalidBody = (): Response =>
  answer({ ok: false, status: 422, body: { body: ['Expected a JSON object.'] } });

/* ────────────────────────────────────────────────────────────────────────────────
   POST /api/session — sign in with the administrator password
   ──────────────────────────────────────────────────────────────────────────────── */

const apiLoginSchema = z.strictObject({ password: z.string().min(1) });

/**
 * The script's equivalent of `loginAction`: same password check, same rate limiter, same
 * signed cookie. The cookie arrives in `Set-Cookie`; the caller sends it back on every
 * later request exactly as a browser would.
 */
export async function apiLogin(request: Request): Promise<Response> {
  const key =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown';

  if (!canAttemptLogin(key).allowed) return answer({ ok: false, status: 429 });

  const parsed = apiLoginSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return answer({ ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors });
  }

  if (!verifyAdminPassword(parsed.data.password)) {
    recordLoginFailure(key);
    return answer({ ok: false, status: 401 });
  }

  clearLoginFailures(key);
  await createSession();
  return answer({ ok: true, data: undefined });
}

/* ────────────────────────────────────────────────────────────────────────────────
   GET /api/taxonomy?subject=project — the live terms, so labels can be resolved
   ──────────────────────────────────────────────────────────────────────────────── */

export async function apiListTaxonomy(request: Request): Promise<Response> {
  if (!(await isAuthorized())) return answer({ ok: false, status: 401 });

  const subject = taxonomySubjectEnum.safeParse(new URL(request.url).searchParams.get('subject'));
  if (!subject.success) {
    return answer({ ok: false, status: 422, body: { subject: ['project, design or media.'] } });
  }

  const result = await toActionResult(async () =>
    (await listTaxonomyRows(subject.data)).map(({ axis, value, labelEn, labelFa }) => ({
      axis,
      value,
      labelEn,
      labelFa,
    })),
  );
  return answer(result);
}

/* ────────────────────────────────────────────────────────────────────────────────
   GET /api/fact-labels — the live labels, so a sheet's credits can be matched (prompt 21)
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * Every fact label, hidden ones included, as `{ id, labelEn, labelFa }`. The importer
 * matches a sheet's "Lead Architect:" against `labelEn` and "معمار ارشد:" against `labelFa`
 * and posts the ids it found; it never creates a label (AGENTS.md, prompt 21, decision ii).
 * Session-checked like `apiListTaxonomy`, because nothing gates `api` in front of it.
 */
export async function apiListFactLabels(): Promise<Response> {
  if (!(await isAuthorized())) return answer({ ok: false, status: 401 });

  const result = await toActionResult(async () =>
    (await listFactLabelRows()).map(({ id, labelEn, labelFa }) => ({ id, labelEn, labelFa })),
  );
  return answer(result);
}

/* ────────────────────────────────────────────────────────────────────────────────
   GET /api/filter-axes?subject=project — the live axes (prompt 24)
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * Every axis of one subject, hidden ones included, so the importer can put a sheet's type,
 * status, scale and year under the axis KEYS the server actually has — and stop a folder
 * whose value belongs on an axis that is not there, or that leaves a required one empty.
 * Session first, like `apiListFactLabels`.
 */
export async function apiListFilterAxes(request: Request): Promise<Response> {
  if (!(await isAuthorized())) return answer({ ok: false, status: 401 });

  const subject = taxonomySubjectEnum.safeParse(new URL(request.url).searchParams.get('subject'));
  if (!subject.success) {
    return answer({ ok: false, status: 422, body: { subject: ['project, design or media.'] } });
  }

  const result = await toActionResult(async () =>
    (await listFilterAxisRows(subject.data)).map(
      ({ key, labelEn, labelFa, kind, required, visible }) => ({
        key,
        labelEn,
        labelFa,
        kind,
        required,
        visible,
      }),
    ),
  );
  return answer(result);
}

/* ────────────────────────────────────────────────────────────────────────────────
   GET /api/projects — every existing slug, so a re-run skips what is already there
   ──────────────────────────────────────────────────────────────────────────────── */

export async function apiListProjects(): Promise<Response> {
  if (!(await isAuthorized())) return answer({ ok: false, status: 401 });

  const result = await toActionResult(async () =>
    (await listProjectRows()).map(row => ({ id: row.id, slug: row.slug })),
  );
  return answer(result);
}

/* ────────────────────────────────────────────────────────────────────────────────
   POST /api/projects — create one project from the dashboard's own submission shape
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * The body is exactly what `ProjectForm` submits (see `projectSubmissionSchema`). A slug
 * that already exists is a 409 rather than the database's UNIQUE violation surfacing as an
 * opaque status 0 — the importer treats 409 as "already imported" and moves on.
 */
export async function apiCreateProject(request: Request): Promise<Response> {
  if (!(await isAuthorized())) return answer({ ok: false, status: 401 });

  const input = await readJson(request);
  if (input === null) return invalidBody();

  const parsed = projectSubmissionSchema.safeParse(input);
  if (!parsed.success) {
    return answer({ ok: false, status: 422, body: z.flattenError(parsed.error).fieldErrors });
  }

  const invalid = await checkFilters('project', parsed.data.filters);
  if (invalid) return answer(invalid);

  // The fact rows' label ids (prompt 21) — the same check `createProjectAction` runs.
  const unknownLabel = await checkFactLabels(parsed.data.credits);
  if (unknownLabel) return answer(unknownLabel);

  if (await getProjectRow(parsed.data.slug)) {
    return answer({ ok: false, status: 409, body: { slug: ['A project with this slug exists.'] } });
  }

  const result = await toActionResult(() => createProject(toProjectColumns(parsed.data)));
  if (!result.ok) return answer(result);

  revalidateTag(CACHE_TAGS.projects, { expire: 0 });
  revalidateTag(projectTag(result.data.slug), { expire: 0 });

  return answer({ ok: true, data: { id: result.data.id, slug: result.data.slug } }, 201);
}
