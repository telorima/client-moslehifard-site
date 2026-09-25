// src/common/lib/files/range.ts
/**
 * An HTTP `Range` header, read against a file's size — the one decision `/api/media` needs
 * before it opens a stored file (prompt 26).
 *
 * ─── WHY THE ROUTE NEEDS THIS AT ALL ──────────────────────────────────────────────
 * A `<video>` is loaded by the BROWSER, in ranged requests: it asks for the first bytes, then
 * for the index at the end of an MP4, then for whatever the reader seeks to. A server that
 * ignores `Range` and answers every request with the whole file breaks that in two ways.
 * Safari refuses to play the file at all, and no browser can seek past what has already
 * downloaded — on a 300 MB lecture, the reader waits for the whole file. `206 Partial
 * Content` is the only server-side requirement for video; everything else is the browser's.
 *
 * ─── THE RULES (RFC 9110 §14) ─────────────────────────────────────────────────────
 *  - `bytes=start-end` — both inclusive. An `end` past the file is clamped to its last byte.
 *  - `bytes=start-`    — from `start` to the end.
 *  - `bytes=-N`        — the LAST N bytes (a suffix); N past the size is the whole file.
 *  - A range starting at or past the size, or a zero-length suffix, is UNSATISFIABLE: 416.
 *  - A header this parser cannot read — another unit, a reversed range, garbage — is
 *    IGNORED, and the answer is the whole file with 200. The RFC allows exactly that, and it
 *    is the safe direction: a client that sent nonsense still gets the file.
 *  - A MULTI-RANGE request (`bytes=0-99,200-299`) is answered as a full 200 too, on
 *    purpose. Serving it means a `multipart/byteranges` body, which no `<video>` asks for;
 *    browsers send one range at a time. The RFC lets a server ignore a Range it will not
 *    honour, and a correct whole file is better than a hand-rolled multipart encoder with no
 *    caller.
 *
 * `If-Range` is not read. It exists so a client never stitches ranges of two different
 * versions of a file, and the bytes at a stored path can never change (the path is
 * generated per upload and the cache header is `immutable`), so every range of a URL is a
 * range of the same file.
 *
 * PURE, like `common/lib/images`: a function of a string and a number, tested without a
 * filesystem or a request.
 */

/** What to answer. `start` and `end` are inclusive byte offsets, as `Content-Range` spells them. */
export type ByteRangeDecision =
  { kind: 'full' } | { kind: 'partial'; start: number; end: number } | { kind: 'unsatisfiable' };

const SINGLE_RANGE = /^(\d*)-(\d*)$/;

export function parseByteRange(header: string | null, size: number): ByteRangeDecision {
  if (header === null) return { kind: 'full' };

  const trimmed = header.trim();
  const unit = /^bytes\s*=\s*/i.exec(trimmed);
  // Another unit, or no `=` at all: not a range this server speaks. Ignored.
  if (!unit) return { kind: 'full' };

  const spec = trimmed.slice(unit[0].length).trim();
  // A multi-range request — answered whole. See the header.
  if (spec.includes(',')) return { kind: 'full' };

  const match = SINGLE_RANGE.exec(spec);
  if (!match) return { kind: 'full' };
  const [, first, last] = match;

  // `bytes=-` names nothing at all.
  if (first === '' && last === '') return { kind: 'full' };

  // A suffix: the last N bytes.
  if (first === '') {
    const length = Number(last);
    if (!Number.isSafeInteger(length)) return { kind: 'full' };
    if (length === 0 || size === 0) return { kind: 'unsatisfiable' };
    return { kind: 'partial', start: Math.max(0, size - length), end: size - 1 };
  }

  const start = Number(first);
  if (!Number.isSafeInteger(start)) return { kind: 'full' };

  const end = last === '' ? size - 1 : Number(last);
  if (!Number.isSafeInteger(end)) return { kind: 'full' };
  // `bytes=500-100` is not a range, it is a malformed header. Ignored, per the RFC.
  if (last !== '' && end < start) return { kind: 'full' };

  if (start >= size) return { kind: 'unsatisfiable' };
  return { kind: 'partial', start, end: Math.min(end, size - 1) };
}
