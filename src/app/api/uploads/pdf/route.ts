// src/app/api/uploads/pdf/route.ts
/**
 * POST /api/uploads/pdf — the way a PDF enters this application (prompt 27).
 *
 * `/api/uploads/video`'s sibling, in the same shape and the same order; read that file's
 * header and `/api/uploads`' first — everything they say about the proxy matcher, raw bytes
 * rather than multipart, the `ActionResult` envelope and the streamed, never-collected body
 * applies here unchanged. A PDF is at most 50 MB rather than 500, and it is still streamed:
 * the store that never holds a body in memory already exists, and collecting 50 MB per
 * concurrent upload is the thing it was written to avoid.
 *
 * ═══ THE VALIDATION ORDER ═════════════════════════════════════════════════════════
 *  1. THE SESSION, as the first statement: 401 before a byte of the body is read.
 *  2. `Content-Length` against `MAX_PDF_UPLOAD_BYTES` — a courtesy, never the enforcement.
 *  3. The stream: `sniffPdf` on the first 1024 bytes (`%PDF-` anywhere in them), then the
 *     cap on the running total. Either refusal leaves no file.
 *
 * Every 413 and 422 body is keyed `pdf`, the name the dashboard's PDF field registers under.
 *
 * ═══ TWO SHORT ROUTES, NOT ONE HELPER ═════════════════════════════════════════════
 * Everything with logic in it is already shared — `readSession`, `storeStream`, the envelope
 * type. What is left in each route is the order of the checks, spelled top to bottom, and
 * that order IS the security argument its header makes. A helper taking a limit, a sniff, a
 * field key and a map from refusals to sentences would be as long as this file, would move the
 * order out of sight of the header that argues it, and would change prompt 26's tested route
 * for no behaviour. So the two routes stay separate and deliberately alike.
 */
import { readSession } from '@/common/services/session';
import { storeStream } from '@/common/services/upload-store';
import { PDF_SNIFF_BYTES, sniffPdf } from '@/common/lib/files';
import { MAX_PDF_UPLOAD_BYTES } from '@/common/constants/uploads';
import type { ActionResult } from '@/common/services/action-result';
import type { UploadedPdf } from '@/common/schemas/pdf';

/** One place the envelope is spelled, so a status and its body can never disagree. */
function answer<T>(result: ActionResult<T>, status: number): Response {
  return Response.json(result, { status });
}

/** The field key is `pdf` in every body — see the header. */
function refuse(status: 413 | 422 | 400, message: string): Response {
  return answer({ ok: false, status, body: { pdf: [message] } }, status);
}

function tooLarge(): Response {
  const megabytes = Math.round(MAX_PDF_UPLOAD_BYTES / (1024 * 1024));
  return refuse(413, `That file is larger than ${megabytes} MB.`);
}

export async function POST(request: Request): Promise<Response> {
  /* 1 — THE SESSION, before the body. */
  const session = await readSession();
  if (session.status !== 'valid') return answer({ ok: false, status: 401 }, 401);

  if (!request.body) return refuse(422, 'No file was sent.');

  /* 2 — the advisory pre-check. A claim, not the enforcement. */
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_PDF_UPLOAD_BYTES) return tooLarge();

  /* 3 — the stream: sniffed, capped, written. */
  const stored = await storeStream(request.body, {
    limit: MAX_PDF_UPLOAD_BYTES,
    sniffBytes: PDF_SNIFF_BYTES,
    sniff: head => sniffPdf(head),
  });

  if (!stored.ok) {
    switch (stored.reason) {
      case 'too-large':
        return tooLarge();
      case 'empty':
        return refuse(422, 'The file was empty.');
      case 'aborted':
        return refuse(400, 'The upload was interrupted. Try again.');
      case 'refused':
        return refuse(422, 'That file is not a PDF.');
    }
  }

  const data: UploadedPdf = { path: stored.path, bytes: stored.bytes };
  return answer({ ok: true, data }, 200);
}
