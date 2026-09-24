// src/common/constants/uploads.ts
/**
 * The upload contract, in ONE file, readable from both sides of the network.
 *
 * The endpoint enforces every limit here and the uploader in the dashboard reads the same
 * values to reject a file before spending the round trip on it. That split is the reason
 * this module is a plain constant file with no `server-only` and no `process.env`: the
 * CLIENT check is feedback, the SERVER check is the rule, and the two must be the same
 * numbers or the interface politely accepts a file the endpoint is about to refuse.
 *
 * Nothing here is a secret and nothing here is configuration. These are product limits —
 * changing one is a code change with a test, not an environment variable somebody can set
 * differently in two places.
 */

/**
 * The formats the endpoint accepts, keyed by the canonical MIME type it will store and
 * serve them under.
 *
 * `extension` is what the stored filename gets, and it is derived from the SNIFFED type,
 * never from the name the client sent — see `common/lib/images/sniff.ts`. `/api/media`
 * maps back the other way, from the stored extension to the `Content-Type` it answers
 * with, so an uploaded file can only ever be served as one of these six.
 *
 * SVG IS DELIBERATELY ABSENT, and it is the one omission worth a sentence: an SVG is a
 * document, not a bitmap. It can carry `<script>`, external references and CSS, and served
 * from this app's own origin — which is exactly what `/api/media` does — it executes with
 * the session cookie in scope. The site already generates every SVG it needs from pure
 * code; there is no reason to accept one from a file picker.
 */
export const ACCEPTED_IMAGE_TYPES = {
  'image/jpeg': { extension: 'jpg', label: 'JPEG' },
  'image/png': { extension: 'png', label: 'PNG' },
  'image/webp': { extension: 'webp', label: 'WebP' },
  'image/avif': { extension: 'avif', label: 'AVIF' },
  'image/gif': { extension: 'gif', label: 'GIF' },
} as const;

/** A MIME type this app stores. */
export type AcceptedImageType = keyof typeof ACCEPTED_IMAGE_TYPES;

/** The stored extensions, which is what `/api/media` allowlists a request path against. */
export const ACCEPTED_IMAGE_EXTENSIONS = Object.values(ACCEPTED_IMAGE_TYPES).map(
  entry => entry.extension,
) as readonly string[];

/**
 * The `accept` attribute for the file input.
 *
 * A HINT ONLY — it filters the picker's dialog and is trivially bypassed by dragging a file
 * in or by choosing "all files". The byte sniff on the server is what actually decides, and
 * this string exists so the common case does not present a person with files that are about
 * to be refused.
 */
export const IMAGE_ACCEPT_ATTRIBUTE = Object.keys(ACCEPTED_IMAGE_TYPES).join(',');

/**
 * 8 MB.
 *
 * Sized for a photograph of a building straight off a camera at web resolution, which is
 * the actual use: the studio's archive is 76 buildings and a cover image is the largest
 * thing anyone will send. It is checked WHILE STREAMING (`/api/uploads`), not after
 * buffering — buffering first and checking after is how a 2 GB body becomes a memory
 * exhaustion with a 413 that arrives too late to matter.
 */
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/**
 * 12000 px on either side.
 *
 * The cap is not about disk — an 8 MB file is 8 MB whatever its dimensions — it is about
 * what happens downstream. `next/image` decodes an uploaded file to re-encode it, and a
 * heavily-compressed image declaring 60000 × 60000 pixels is a decompression bomb: a few
 * hundred kilobytes on the wire that asks the optimizer for ~14 GB of bitmap. The
 * dimensions are read from the file's own header before it is stored, so a bomb is refused
 * at the door rather than at the first request for its optimized variant.
 */
export const MAX_IMAGE_DIMENSION = 12_000;

/**
 * The path prefix every stored image is served under.
 *
 * SAME-ORIGIN, which is what makes `NEXT_PUBLIC_MEDIA_URL` stay unset and
 * `mediaRemotePatterns()` in `next.config.ts` correctly keep returning an empty list: the
 * image optimizer needs no `remotePatterns` entry for a path on its own origin. See that
 * function's comment for what would change if storage ever moved off this app.
 */
export const MEDIA_URL_PREFIX = '/api/media';

/** `2026/08/9f3c….jpg` -> `/api/media/2026/08/9f3c….jpg`. */
export function mediaUrl(storedPath: string): string {
  return `${MEDIA_URL_PREFIX}/${storedPath}`;
}

/**
 * THE PICTURE AN EMPTY IMAGE SLOT SHOWS.
 *
 * One shipped bitmap in `public/`, 1080 × 675, used wherever a record or a page has no
 * uploaded photograph. It lives beside `mediaUrl` because this file already owns the one
 * question "where does a picture's URL come from"; the answer simply has two branches now.
 *
 * ═══ WHAT THIS IS AND IS NOT (prompt 15) ══════════════════════════════════════════
 * It is a PARTIAL reversal of prompt 14's "a record with no photograph shows no
 * photograph". The per-record generated DRAWINGS do not come back: `drawingSet`, `kindFor`
 * and the seed arithmetic stay uncalled for records, and `common/lib/art/` keeps exactly
 * the two callers it had. What comes back is a fallback PICTURE for an empty slot, and it
 * is one shipped file rather than art derived from the record — so every empty slot on the
 * site shows the same image, which is the honest reading of "not uploaded yet".
 *
 * ═══ WHY A CONSTANT AND NOT THE STRING ════════════════════════════════════════════
 * Seven call sites across `common/components/collection/`, `modules/studio`,
 * `modules/contact` and `modules/media`. A literal repeated seven times is seven places to
 * miss when the file is renamed, and nothing would fail — `next/image` would 404 quietly
 * behind a frame that already looks empty.
 *
 * ═══ IT IS DECORATIVE, SO IT TAKES `alt=""` ═══════════════════════════════════════
 * At every call site. It describes no record and says nothing a reader needs; announcing
 * "placeholder" 76 times down a projects grid is noise, and inventing a sentence for it
 * would be describing a picture of nothing. The rule that a REAL photograph is never
 * undescribed (`common/schemas/image.ts`, `toLocaleImage`) is untouched and applies to the
 * other branch of every one of those call sites.
 *
 * ═══ SAME-ORIGIN, SO THE OPTIMIZER NEEDS NO CONFIGURATION ═════════════════════════
 * A static file under `public/`, so `next/image` optimises it with no `remotePatterns`
 * entry — `mediaRemotePatterns()` in `next.config.ts` only gates fetching from elsewhere.
 *
 * ═══ 1080 × 675 IS 8:5 ═══════════════════════════════════════════════════════════
 * ~~`.card__frame` (`panel.css:155`), `.gband__f` (`route.css`) and `.detail__plate`
 * (`panel.css:281`) are all `aspect-ratio: 4 / 3`, and every call site renders this with
 * `fill` + `object-fit: cover`, so it is cropped top and bottom exactly as an uploaded
 * photograph of the same shape would be.~~ SINCE PROMPT 18 the card and the detail head
 * render it at its own 8:5, from `PLACEHOLDER_IMAGE_SIZE` below, the way they render any
 * photograph whose size is known. The studio and contact slots still `fill` + `cover`.
 */
export const PLACEHOLDER_IMAGE_PATH = '/placeholder.webp';

/**
 * The placeholder's own size, which the file's header states (a lossless WebP, 1080 × 675).
 *
 * Since prompt 18 the projects, design and media frames follow a picture's shape instead of
 * cropping it to 4:3, and a picture whose size is known renders with `width` / `height`
 * rather than `fill`. This one is always known — it is a file in the repository — so it
 * renders at 8:5 like any 1080 × 675 photograph would. Change the file and change these.
 */
export const PLACEHOLDER_IMAGE_SIZE = { width: 1080, height: 675 } as const;

/**
 * The shape a stored path may take, and the ONLY shape `/api/uploads` generates:
 * `YYYY/MM/<32 hex characters>.<extension>`.
 *
 * It is validated on BOTH ends and that is not belt-and-braces. On the write side it is a
 * self-check that the generator has not drifted. On the read side — the write schemas that
 * accept a path from the dashboard — it is the actual boundary: the browser sends the path
 * back as an ordinary form value on save, so without this a crafted submission could put
 * `../../etc/passwd` in the column and have `/api/media` asked for it on every render.
 * `/api/media` refuses that anyway by resolving and prefix-checking, but a column that can
 * only hold a well-formed path is one fewer thing depending on that route being right.
 */
export const STORED_IMAGE_PATH_PATTERN = new RegExp(
  `^\\d{4}/\\d{2}/[0-9a-f]{32}\\.(?:${ACCEPTED_IMAGE_EXTENSIONS.join('|')})$`,
);
