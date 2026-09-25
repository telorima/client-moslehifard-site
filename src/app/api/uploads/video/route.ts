// src/app/api/uploads/video/route.ts
/**
 * POST /api/uploads/video — the way a VIDEO enters this application (prompt 26).
 *
 * The sibling of `/api/uploads`, and the same design read top to bottom: raw bytes, not
 * multipart; the `ActionResult` envelope with the HTTP status matching; a generated path.
 * Read that file's header first — everything it says about the proxy matcher, the
 * validation order and the envelope applies here unchanged. What differs is one thing:
 *
 * ═══ THE BODY IS STREAMED TO DISK, NEVER COLLECTED ════════════════════════════════
 * `/api/uploads` collects an image (8 MB at most) into memory before sniffing it, because
 * its dimension check needs bytes deep into a JPEG. A video is up to 500 MB, and holding
 * that per concurrent upload is how a small VPS runs out of memory. `storeStream` writes
 * each chunk to a `.part` file as it arrives, sniffs the first few KB once, and enforces the
 * cap on a running total — so the heap holds one chunk at a time whatever the file's size.
 *
 * ═══ THE VALIDATION ORDER ═════════════════════════════════════════════════════════
 *  1. THE SESSION, as the first statement: 401 before a byte of the body is read. The proxy
 *     matcher excludes `api`, so nothing else stands in front of this handler.
 *  2. `Content-Length` against `MAX_VIDEO_UPLOAD_BYTES` — a courtesy that refuses a 2 GB
 *     file before it is sent. A claim, never the enforcement.
 *  3. The stream itself: the sniff on the first bytes (MP4 or WebM, a QuickTime `.mov`
 *     named as such), then the cap on the running total. Either refusal leaves no file.
 *
 * Every 413 and 422 body is keyed `video`, the name the dashboard's video field registers
 * under, so the message lands on the control the owner is looking at.
 *
 * ═══ A LONG UPLOAD AND NODE'S REQUEST TIMEOUT ═════════════════════════════════════
 * Node's HTTP server abandons a request whose body has not fully arrived within
 * `server.requestTimeout`, 300 s by default, and Next 16.3's `next start` and standalone
 * `server.js` neither set nor expose it. A 500 MB file on a slow connection can pass that.
 * Measured: cut off with a 408 after 304 s. AGENTS.md, prompt 26, D2 records that and the
 * owner's options (it is owed, not fixed); when it fires, the body stream errors,
 * `storeStream` answers `aborted` and unlinks its `.part`.
 */
import { readSession } from '@/common/services/session';
import { storeStream } from '@/common/services/upload-store';
import { sniffVideo, VIDEO_SNIFF_BYTES } from '@/common/lib/files';
import { MAX_VIDEO_UPLOAD_BYTES } from '@/common/constants/uploads';
import type { ActionResult } from '@/common/services/action-result';
import type { UploadedVideo } from '@/common/schemas/video';

/** One place the envelope is spelled, so a status and its body can never disagree. */
function answer<T>(result: ActionResult<T>, status: number): Response {
  return Response.json(result, { status });
}

function refuse(status: 413 | 422 | 400, message: string): Response {
  return answer({ ok: false, status, body: { video: [message] } }, status);
}

/** The field key is `video` in every body — see the header. */
function tooLarge(): Response {
  const megabytes = Math.round(MAX_VIDEO_UPLOAD_BYTES / (1024 * 1024));
  return refuse(413, `That file is larger than ${megabytes} MB.`);
}

export async function POST(request: Request): Promise<Response> {
  /* 1 — THE SESSION, before the body. */
  const session = await readSession();
  if (session.status !== 'valid') return answer({ ok: false, status: 401 }, 401);

  if (!request.body) return refuse(422, 'No file was sent.');

  /* 2 — the advisory pre-check. A claim, not the enforcement. */
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_VIDEO_UPLOAD_BYTES) return tooLarge();

  /* 3 — the stream: sniffed, capped, written. */
  const stored = await storeStream(request.body, {
    limit: MAX_VIDEO_UPLOAD_BYTES,
    sniffBytes: VIDEO_SNIFF_BYTES,
    sniff: head => sniffVideo(head),
  });

  if (!stored.ok) {
    switch (stored.reason) {
      case 'too-large':
        return tooLarge();
      case 'empty':
        return refuse(422, 'The file was empty.');
      case 'aborted':
        // The client is usually gone by now; this is for the log and for a client that is not.
        return refuse(400, 'The upload was interrupted. Try again.');
      case 'refused':
        return refuse(
          422,
          stored.refusal === 'quicktime'
            ? 'That is a QuickTime (.mov) file. Export it as MP4 (H.264) and upload that.'
            : 'That file is not an MP4 or WebM video.',
        );
    }
  }

  const data: UploadedVideo = { path: stored.path, bytes: stored.bytes };
  return answer({ ok: true, data }, 200);
}
