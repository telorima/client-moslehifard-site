// src/common/services/upload-store.ts
/**
 * THE ONLY MODULE THAT TOUCHES `UPLOAD_DIR`. Files go in through here and come out through
 * here; the two route handlers know a stored PATH and nothing about a directory.
 *
 * It is the ring-3 service for a store that happens to be a filesystem rather than a
 * database — same rule as every other service in this folder: `server-only`, reads its
 * configuration through `common/config/server-env` and never `process.env`, exposes plain
 * typed functions, and holds no UI copy and no HTTP status. `/api/uploads` and
 * `/api/media/[...path]` call this the way a page calls `project-service`.
 *
 * ─── THE PATH IS GENERATED, NEVER RECEIVED ────────────────────────────────────────
 * A stored path is `YYYY/MM/<16 random bytes as hex>.<sniffed extension>` and every
 * component of it is produced here:
 *
 *  - The DATE PARTITION keeps one directory from growing to tens of thousands of entries,
 *    which is what makes an `ls` during an incident usable and keeps a directory scan off
 *    the read path.
 *  - The RANDOM ID is the filename. Two people uploading `photo.jpg` must not collide, and
 *    more importantly the client's filename must never reach the filesystem at all: a
 *    caller-controlled path component is a path traversal, and sanitizing one correctly for
 *    every encoding, separator and unicode normalization is a problem nobody needs to have.
 *    16 bytes of `crypto.randomBytes` is 2^128; a collision is not a case worth handling.
 *  - The EXTENSION comes from the byte sniff, not from the upload. So a file that claims
 *    `.jpg` and is actually a PNG is stored — and later served — as a PNG, and a file that
 *    is neither never gets this far.
 *
 * The original filename is not stored anywhere, and that is a deliberate omission rather
 * than an oversight: nothing renders it, the alt text is what describes the image, and a
 * name like `IMG_4471 final FINAL (client's copy).jpg` is a liability the moment it is
 * echoed into a page or a log.
 *
 * ─── ORPHANS ARE SWEPT, NOT TRANSACTED (open decision, resolved) ──────────────────
 * A file is written the moment it is uploaded, before the record that references it is
 * saved — so an editor who uploads a picture and then closes the tab leaves a file nothing
 * points at. The alternative is a two-phase commit between a filesystem and a database that
 * cannot share a transaction, which is a real distributed-systems problem to solve for a
 * studio's photograph. `listAllStoredPaths()` below is the read half of the documented
 * sweep; AGENTS.md and the README carry the procedure. An unbounded directory on a volume
 * is an outage six months out, and a sweep is the cheap thing that prevents it.
 */
import 'server-only';
import { randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import {
  mkdir,
  open,
  readdir,
  realpath,
  rename,
  stat,
  unlink,
  writeFile,
  type FileHandle,
} from 'node:fs/promises';
import { join, resolve, sep } from 'node:path';
import { Readable } from 'node:stream';
import { serverEnv } from '@/common/config/server-env';
import {
  SERVABLE_EXTENSIONS,
  STORED_IMAGE_PATH_PATTERN,
  STORED_PDF_PATH_PATTERN,
  STORED_VIDEO_PATH_PATTERN,
} from '@/common/constants/uploads';
import { displayedSize, SNIFF_BYTES } from '@/common/lib/images';
import { parseByteRange } from '@/common/lib/files';

/** Where a stored file ended up, and what it turned out to be. */
export interface StoredImage {
  /** Relative to `UPLOAD_DIR`, forward slashes, e.g. `2026/08/9f3c….jpg`. */
  path: string;
  width: number;
  height: number;
  bytes: number;
}

/**
 * What `openStoredFile` hands a route handler: the status to answer and what goes with it.
 * `size` is always the WHOLE file's, which is what `Content-Range` names after the slash.
 */
export type StoredFileRead =
  | { status: 200; body: ReadableStream<Uint8Array>; contentType: string; size: number }
  | {
      status: 206;
      body: ReadableStream<Uint8Array>;
      contentType: string;
      size: number;
      /** Inclusive, as `Content-Range` spells them. */
      start: number;
      end: number;
    }
  | { status: 416; contentType: string; size: number };

/* ────────────────────────────────────────────────────────────────────────────────
   Writing
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * Build the stored path for a file of this type. Exported for the test that asserts the
 * generator and `STORED_IMAGE_PATH_PATTERN` agree — a generator that drifts from the
 * pattern would produce paths the write schemas then refuse, on save, with a validation
 * message about a field nobody typed into.
 */
export function generateStoredPath(extension: string, now = new Date()): string {
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${year}/${month}/${randomBytes(16).toString('hex')}.${extension}`;
}

/**
 * Write bytes to a generated path and return where they landed.
 *
 * WRITTEN TO A TEMPORARY NAME AND RENAMED. `rename` within one filesystem is atomic, so a
 * reader can only ever see the complete file or no file — never the half of it that had
 * been flushed when the process was killed mid-write. A half-written JPEG is worse than a
 * missing one: it renders as a grey band, passes every existence check, and looks like a
 * rendering bug.
 */
export async function storeImage(
  bytes: Uint8Array,
  extension: string,
): Promise<{ path: string; bytes: number }> {
  const path = generateStoredPath(extension);
  const absolute = join(uploadRoot(), ...path.split('/'));
  const temporary = `${absolute}.${randomBytes(6).toString('hex')}.part`;

  await mkdir(join(absolute, '..'), { recursive: true });
  await writeFile(temporary, bytes, { flag: 'wx' });
  try {
    await rename(temporary, absolute);
  } catch (error) {
    // Leaving a `.part` file behind on a failed rename would be an orphan the sweep does
    // not know about, since it matches no stored path. Best-effort, and the original
    // failure is what propagates.
    await unlink(temporary).catch(() => undefined);
    throw error;
  }

  return { path, bytes: bytes.byteLength };
}

/** What `storeStream`'s caller says about the leading bytes: an extension, or why not. */
export type StreamSniff<R extends string> =
  { ok: true; extension: string } | { ok: false; reason: R };

/** How `storeStream` ended. Only `ok: true` left a file behind. */
export type StreamStoreResult<R extends string> =
  | { ok: true; path: string; bytes: number }
  | { ok: false; reason: 'too-large' | 'empty' | 'aborted' }
  | { ok: false; reason: 'refused'; refusal: R };

/**
 * Stream a request body to a generated path, never holding it in memory (prompt 26).
 *
 * ─── WHY THIS IS NOT `storeImage` ─────────────────────────────────────────────────
 * `/api/uploads` collects an image (8 MB at most) into ONE buffer, because it has to: the
 * dimension check reads a JPEG's `SOFn` marker, which can sit 60 KB in, and the bytes are
 * then written in one call. A video is up to 500 MB, and holding that per concurrent upload
 * is how a small VPS runs out of memory. So this writes each chunk to the `.part` file AS IT
 * ARRIVES, awaiting each write before reading the next chunk — the disk's pace is the
 * socket's pace, and the heap holds one chunk at a time.
 *
 * ─── THE ORDER ────────────────────────────────────────────────────────────────────
 *  1. Chunks are held only until `sniffBytes` have arrived (a few KB) — the head buffer.
 *  2. The head is sniffed ONCE. A refusal cancels the reader and nothing was ever written:
 *     no file is created for bytes that are not a video.
 *  3. On a pass, the extension is known, so the path is generated and the `.part` file is
 *     opened (`wx`: it must not already exist), the head written, and every later chunk
 *     appended with a running total.
 *  4. Past `limit` — or a body that stops arriving (the client gave up, the server's
 *     request timeout fired) — cancels the reader, closes and UNLINKS the `.part`, and
 *     answers why. A `.part` left behind matches no stored path, so the sweep would never
 *     find it; the extension allowlist keeps it unservable in the meantime.
 *  5. On success: close, then the same atomic `rename` `storeImage` does, so a reader sees
 *     the whole file or none.
 */
export async function storeStream<R extends string>(
  body: ReadableStream<Uint8Array>,
  options: {
    limit: number;
    sniffBytes: number;
    sniff: (head: Uint8Array) => StreamSniff<R>;
  },
): Promise<StreamStoreResult<R>> {
  const reader = body.getReader();
  const head: Uint8Array[] = [];
  let headBytes = 0;
  let total = 0;
  /** The `.part` file once the sniff has passed — an object, so the helpers below share it. */
  const part: { handle: FileHandle | null; temporary: string | null; path: string | null } = {
    handle: null,
    temporary: null,
    path: null,
  };

  const abandon = async <T>(result: T): Promise<T> => {
    await reader.cancel().catch(() => undefined);
    await part.handle?.close().catch(() => undefined);
    if (part.temporary) await unlink(part.temporary).catch(() => undefined);
    part.handle = null;
    part.temporary = null;
    return result;
  };

  /** Sniff the head and open the `.part` file, or refuse. `null` means "go on". */
  const begin = async (): Promise<StreamStoreResult<R> | null> => {
    const joined = concat(head, headBytes);
    head.length = 0;
    const verdict = options.sniff(joined.subarray(0, options.sniffBytes));
    if (!verdict.ok) return abandon({ ok: false, reason: 'refused', refusal: verdict.reason });

    const path = generateStoredPath(verdict.extension);
    const absolute = join(uploadRoot(), ...path.split('/'));
    const temporary = `${absolute}.${randomBytes(6).toString('hex')}.part`;
    await mkdir(join(absolute, '..'), { recursive: true });
    part.path = path;
    part.temporary = temporary;
    part.handle = await open(/* turbopackIgnore: true */ temporary, 'wx');
    await part.handle.write(joined);
    return null;
  };

  try {
    for (;;) {
      let chunk: ReadableStreamReadResult<Uint8Array>;
      try {
        chunk = await reader.read();
      } catch {
        // The body stopped arriving: the client closed the tab, or Node's request timeout
        // destroyed the socket. There is nobody to answer; clean up and say so.
        return await abandon({ ok: false, reason: 'aborted' });
      }
      if (chunk.done) break;
      const value = chunk.value;
      if (value.byteLength === 0) continue;

      total += value.byteLength;
      if (total > options.limit) return await abandon({ ok: false, reason: 'too-large' });

      if (part.handle) {
        await part.handle.write(value);
        continue;
      }
      head.push(value);
      headBytes += value.byteLength;
      if (headBytes >= options.sniffBytes) {
        const refused = await begin();
        if (refused) return refused;
      }
    }

    if (total === 0) return await abandon({ ok: false, reason: 'empty' });
    // A body shorter than the sniff window ends here without having been sniffed yet.
    if (!part.handle) {
      const refused = await begin();
      if (refused) return refused;
    }

    const { handle, temporary, path } = part;
    if (!handle || !temporary || !path) return await abandon({ ok: false, reason: 'empty' });
    await handle.close();
    part.handle = null;
    await rename(temporary, join(uploadRoot(), ...path.split('/')));
    part.temporary = null;
    return { ok: true, path, bytes: total };
  } catch (error) {
    // A write or the rename failed (a full disk, a permission). Same cleanup; the failure is
    // what propagates, and the route answers 500 through the framework.
    await abandon(undefined);
    throw error;
  } finally {
    reader.releaseLock();
  }
}

/* ────────────────────────────────────────────────────────────────────────────────
   Reading — and the path-traversal defence
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * Resolve a REQUESTED path against `UPLOAD_DIR`, or answer `null`.
 *
 * ─── THIS IS THE SECURITY BOUNDARY OF `/api/media`, SO READ THE ORDER ─────────────
 * The check is: resolve first, then compare the RESULT's prefix. It is emphatically NOT a
 * scan of the incoming string for `..`, and the difference is the whole point:
 *
 *  - The framework has already percent-decoded the segments by the time a route handler
 *    sees them, and a decoder that runs before a string check can be fed `%2e%2e`,
 *    `%252e%252e`, `..%2f`, overlong UTF-8, or a backslash on a platform that accepts one.
 *    Every one of those is a different string and the same directory.
 *  - `path.resolve` normalizes `..` for real, so `a/../../etc/passwd` becomes `/etc/passwd`
 *    and the prefix comparison then simply fails. There is no list of tricks to keep up
 *    with, because the comparison is on the answer rather than on the question.
 *  - `realpath` is the second half and covers what resolution cannot: a SYMLINK inside
 *    `UPLOAD_DIR` pointing anywhere else resolves lexically to a path that IS under the
 *    root, and only asking the filesystem where it really goes catches it. The root is
 *    realpath'd too, or a symlinked upload directory would fail its own check.
 *  - The trailing `sep` on the prefix is not cosmetic: without it `/data/uploads-evil`
 *    passes a `startsWith('/data/uploads')` test.
 *
 * The EXTENSION ALLOWLIST is the belt to that braces. Even a path that resolves inside the
 * root may only be served if it ends in one of the extensions this app stores, so a stray
 * `.env`, `.sql` backup or `.part` file that ended up in the volume is not readable through
 * this route by anyone who guesses its name.
 *
 * `null` for every failure, with no distinction between "escaped", "not there" and "wrong
 * extension" — the caller answers 404 for all three. Telling a prober which of their
 * attempts resolved to a real file outside the root is telling them the traversal worked.
 */
export async function resolveStoredPath(segments: readonly string[]): Promise<string | null> {
  if (segments.length === 0) return null;
  // A NUL byte truncates a path in some syscalls; reject rather than normalize.
  if (segments.some(segment => segment.length === 0 || segment.includes('\0'))) return null;

  const extension = segments[segments.length - 1].split('.').pop()?.toLowerCase() ?? '';
  // Images, videos (prompt 26) and PDFs (prompt 27) — `SERVABLE_EXTENSIONS` is those lists
  // and nothing else.
  if (!SERVABLE_EXTENSIONS.includes(extension)) return null;

  let root: string;
  try {
    root = await realpath(uploadRoot());
  } catch {
    // The directory does not exist yet (nothing has ever been uploaded). Nothing to serve.
    return null;
  }

  const candidate = resolve(root, ...segments);
  let actual: string;
  try {
    actual = await realpath(candidate);
  } catch {
    return null; // no such file, a broken symlink, or no permission — all one answer
  }

  return actual === root || actual.startsWith(root + sep) ? actual : null;
}

/**
 * Open a stored file for streaming — the whole of it, or the byte range a request asked
 * for — or answer `null`.
 *
 * ─── THE RANGE (prompt 26) ─────────────────────────────────────────────────────────
 * `/api/media` passes the request's `Range` header straight through, and the decision is
 * `parseByteRange` in `common/lib/files` — pure, and tested on its own. It needs the file's
 * size, which only this module can read, so the header comes here rather than the route
 * resolving the size itself. A satisfiable range streams exactly `start..end` through
 * `createReadStream({ start, end })`; the file descriptor is opened at that offset and
 * nothing before it is read. An unsatisfiable one opens nothing and answers 416 with the
 * size. This replaced `openStoredImage`, whose one caller was the route.
 *
 * ─── THE `turbopackIgnore` COMMENTS ARE NOT DECORATION ────────────────────────────
 * `stat` and `createReadStream` are called with a path the tracer cannot see through — it
 * is resolved at runtime from `UPLOAD_DIR`, which is an absolute path OUTSIDE the project
 * and unknowable at build time. Faced with that, Turbopack's static analysis gives up and
 * traces THE WHOLE PROJECT into `output: 'standalone'`, and the build says so.
 *
 * Measured rather than assumed: without these two comments the standalone output carries
 * 292 source files, `src/` and `public/` included — the exact thing standalone tracing
 * exists to avoid, and which the container image in `Dockerfile` then ships.
 *
 * The opt-out is correct here rather than a suppression, and the distinction matters
 * because AGENTS.md bans suppressions: there is genuinely nothing for the tracer to find.
 * These files are not build inputs, they are not in the repository, and they live on a
 * mounted volume that does not exist until the container runs. Telling the tracer to stop
 * looking is the accurate answer, not a silenced warning.
 *
 * STREAMED, NOT READ INTO MEMORY. `createReadStream` hands the platform a file descriptor
 * and lets it push chunks; `readFile` would hold every byte of every concurrently-requested
 * image in the heap at once, which on a page of twelve photographs is the difference
 * between a few kilobytes of buffers and a hundred megabytes.
 *
 * The `Content-Type` is derived from the STORED extension, which this module generated from
 * a byte sniff — so it is a fact about the file rather than a claim from whoever asked for
 * it, and the set it can take is closed.
 */
export async function openStoredFile(
  segments: readonly string[],
  rangeHeader: string | null,
): Promise<StoredFileRead | null> {
  const absolute = await resolveStoredPath(segments);
  if (!absolute) return null;

  const info = await stat(/* turbopackIgnore: true */ absolute).catch(() => null);
  // A directory inside the store resolves and passes the prefix check; only a regular file
  // is servable.
  if (!info?.isFile()) return null;

  const extension = absolute.split('.').pop()?.toLowerCase() ?? '';
  const contentType = CONTENT_TYPE_BY_EXTENSION[extension];
  if (!contentType) return null;

  const size = info.size;
  const range = parseByteRange(rangeHeader, size);
  if (range.kind === 'unsatisfiable') return { status: 416, contentType, size };

  if (range.kind === 'partial') {
    return {
      status: 206,
      body: Readable.toWeb(
        createReadStream(/* turbopackIgnore: true */ absolute, {
          start: range.start,
          end: range.end,
        }),
      ) as ReadableStream<Uint8Array>,
      contentType,
      size,
      start: range.start,
      end: range.end,
    };
  }

  return {
    status: 200,
    body: Readable.toWeb(
      createReadStream(/* turbopackIgnore: true */ absolute),
    ) as ReadableStream<Uint8Array>,
    contentType,
    size,
  };
}

/**
 * The size a stored photograph is DISPLAYED at, read from its own header — or `null`.
 *
 * ─── WHY THIS EXISTS (prompt 18) ─────────────────────────────────────────────────
 * Until prompt 18 every frame on the site was a fixed 4:3 box with the photograph cropped
 * to cover it, so no render needed an intrinsic size and none was stored. Now a portrait
 * photograph is shown as a portrait on the grids and the detail pages, and a render needs
 * the ratio BEFORE the image loads or the page shifts when it does. The upload endpoint has
 * always measured each file and nothing kept the answer; rather than add columns, a
 * migration and a backfill (AGENTS.md, prompt 18, decision i), the content services ask the
 * file, inside their `'use cache'` functions — so each file is read once per cache entry,
 * and again only when a dashboard save purges that entry's tag.
 *
 * ─── HOW ─────────────────────────────────────────────────────────────────────────
 *  - The path goes through `resolveStoredPath` like every other read, so the traversal
 *    defence, the symlink check and the extension allowlist are the ones `/api/media`
 *    relies on. The path is never joined here.
 *  - Only the first `SNIFF_BYTES` are read — enough for a JPEG with a large EXIF block,
 *    per `sniff.ts` — never the whole file.
 *  - `displayedSize`, not `sniffImage`: a phone's portrait JPEG is stored sideways with an
 *    EXIF orientation, and the browser and the optimizer both turn it upright.
 *
 * `null` FOR EVERY FAILURE — a missing file, an unreadable one, a directory, an unknown
 * format, a path that escapes the root. A render with no size falls back to a fixed frame
 * with the photograph contained in it, so a copy of the database without its upload volume
 * (a dev machine, CI's fixture) renders and BUILDS rather than throwing.
 */
export async function readStoredImageSize(
  path: string,
): Promise<{ width: number; height: number } | null> {
  const absolute = await resolveStoredPath(path.split('/'));
  if (!absolute) return null;

  try {
    // `turbopackIgnore`: a runtime path outside the project — see `openStoredImage`.
    const handle = await open(/* turbopackIgnore: true */ absolute, 'r');
    try {
      const buffer = new Uint8Array(SNIFF_BYTES);
      const { bytesRead } = await handle.read(buffer, 0, SNIFF_BYTES, 0);
      return displayedSize(buffer.subarray(0, bytesRead));
    } finally {
      await handle.close();
    }
  } catch {
    return null; // EISDIR, EACCES, a file removed since it resolved — all one answer
  }
}

/* ────────────────────────────────────────────────────────────────────────────────
   The sweep's read half
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * Every stored path currently on disk, in the same `YYYY/MM/id.ext` spelling the database
 * columns hold — so the sweep is a set difference and nothing has to translate between two
 * representations of one file.
 *
 * Nothing in the request path calls this. It exists for the documented reclamation
 * procedure (AGENTS.md, README) and for the test that pins the round trip from
 * `storeImage`'s output to this listing.
 */
export async function listAllStoredPaths(): Promise<string[]> {
  const root = uploadRoot();
  const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
  return (
    entries
      .filter(entry => entry.isFile())
      .map(entry =>
        // `parentPath` is absolute; the stored spelling is relative with forward slashes.
        join(entry.parentPath, entry.name)
          .slice(root.length + 1)
          .split(sep)
          .join('/'),
      )
      // Videos (prompt 26) and PDFs (prompt 27) too: the sweep's set difference has to see
      // every stored file.
      .filter(
        path =>
          STORED_IMAGE_PATH_PATTERN.test(path) ||
          STORED_VIDEO_PATH_PATTERN.test(path) ||
          STORED_PDF_PATH_PATTERN.test(path),
      )
      .sort()
  );
}

/* ────────────────────────────────────────────────────────────────────────────────
   Internals
   ──────────────────────────────────────────────────────────────────────────────── */

const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  // Prompt 26. The stored extension came from `sniffVideo`, like an image's from its sniff.
  mp4: 'video/mp4',
  webm: 'video/webm',
  // Prompt 27. From `sniffPdf`. Range requests matter here too: pdf.js fetches a large
  // linearised PDF in ranges rather than whole.
  pdf: 'application/pdf',
};

/** A few chunks -> one buffer. Only ever the sniff head (a few KB), never a body. */
function concat(chunks: readonly Uint8Array[], length: number): Uint8Array {
  const out = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Read through `serverEnv`, never `process.env` — the same rule `db.ts` follows, and for
 * the same reason: the schema is what guarantees the value is present and absolute, and a
 * second reader would bypass both checks.
 *
 * Read per call rather than captured at module scope so a test can point the store
 * somewhere else without re-importing the module graph.
 */
function uploadRoot(): string {
  return serverEnv.UPLOAD_DIR;
}
