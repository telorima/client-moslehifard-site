// src/common/lib/files/sniff.ts
/**
 * What an uploaded VIDEO actually is, read from its own leading bytes (prompt 26) — and,
 * since prompt 27, whether an uploaded file is a PDF (`sniffPdf`, at the foot of the file).
 *
 * The same argument as `common/lib/images/sniff.ts`: the `Content-Type` header and the
 * extension are the caller's claim, and `mv notes.txt talk.mp4` is the whole attack. The
 * container's own signature is the one statement about the file its sender did not compose,
 * and the stored extension is derived from THIS answer, never from the upload's name.
 *
 * ─── IT PROVES THE CONTAINER, NOT THE CODEC ───────────────────────────────────────
 * An MP4 is a box that can hold H.264, H.265, AV1 or ProRes; a WebM can hold VP8, VP9 or
 * AV1. This module reads the box and stops there — naming the codec means walking the
 * `moov` atom, which can sit at the END of an MP4, i.e. after every byte has arrived. So a
 * file that passes here can still be one some browser cannot decode (an HEVC MP4 in Firefox,
 * say). That is why the uploader's help text says "MP4 with H.264 video and AAC audio plays
 * everywhere": the owner exports that, and nothing here pretends to check it.
 *
 * ─── THE RULES ────────────────────────────────────────────────────────────────────
 *  - MP4 (ISO base media): bytes 4–7 are `ftyp`. The MAJOR BRAND at 8–11 is read, and
 *    `qt  ` — a QuickTime `.mov` — is refused with its own reason, because Chrome and
 *    Firefox often cannot play one and "export it as MP4" is an instruction the owner can
 *    act on. An old-style QuickTime file with no `ftyp` at all, starting straight into a
 *    `moov`, `mdat`, `wide`, `free` or `skip` atom, gets the same reason.
 *  - WebM: the EBML magic `1A 45 DF A3`, and a `DocType` element (id `42 82`) in the header
 *    that reads `webm`. A Matroska `.mkv` carries `matroska` there and is refused as
 *    unrecognized — browsers play some of those and not others.
 *  - Anything else: unrecognized.
 *
 * PURE: one function of a `Uint8Array`, no filesystem, no `Buffer`-only API, no dependency.
 */
import {
  ACCEPTED_PDF_TYPES,
  ACCEPTED_VIDEO_TYPES,
  type AcceptedPdfType,
  type AcceptedVideoType,
} from '@/common/constants/uploads';

/**
 * How many leading bytes the sniff needs. The `ftyp` box is the first thing in an MP4 and
 * the EBML header the first thing in a WebM — both are a few dozen bytes. 4 KB is generous,
 * and it is also all `storeStream` holds in memory before it knows what it is writing.
 */
export const VIDEO_SNIFF_BYTES = 4 * 1024;

export type SniffedVideo =
  | { ok: true; type: AcceptedVideoType; extension: string }
  | { ok: false; reason: 'quicktime' | 'unrecognized' };

const EBML_MAGIC = [0x1a, 0x45, 0xdf, 0xa3] as const;
/** Top-level atoms a pre-`ftyp` QuickTime file may open with. */
const QUICKTIME_LEAD_ATOMS = ['moov', 'mdat', 'wide', 'free', 'skip'] as const;

/** ASCII compare at an offset, bounds-checked. */
function ascii(bytes: Uint8Array, offset: number, text: string): boolean {
  if (offset + text.length > bytes.length) return false;
  for (let i = 0; i < text.length; i += 1) {
    if (bytes[offset + i] !== text.charCodeAt(i)) return false;
  }
  return true;
}

function accepted(type: AcceptedVideoType): SniffedVideo {
  return { ok: true, type, extension: ACCEPTED_VIDEO_TYPES[type].extension };
}

/**
 * An EBML variable-length integer at `offset`: the count of leading zero bits in the first
 * byte is the number of bytes that follow, and the marker bit is not part of the value.
 * `null` for a malformed one or one that runs past the buffer.
 */
function readVint(bytes: Uint8Array, offset: number): { value: number; width: number } | null {
  const first = bytes[offset];
  if (first === undefined || first === 0) return null;
  let width = 1;
  while (width <= 8 && (first & (0x80 >> (width - 1))) === 0) width += 1;
  if (width > 8 || offset + width > bytes.length) return null;
  let value = first & (0xff >> width);
  for (let i = 1; i < width; i += 1) value = value * 256 + bytes[offset + i]!;
  return { value, width };
}

/** The EBML header's `DocType`, or `null` when there is none in the bytes given. */
function ebmlDocType(bytes: Uint8Array): string | null {
  // The header element's own id is the magic; its size follows, then its children, one of
  // which is DocType (`42 82`). Scanning for the id within the header is enough — the
  // header is a few dozen bytes and holds nothing that could contain those two bytes by
  // accident before DocType does in any file a real encoder writes.
  const size = readVint(bytes, EBML_MAGIC.length);
  if (!size) return null;
  const headerEnd = Math.min(bytes.length, EBML_MAGIC.length + size.width + size.value);
  for (let i = EBML_MAGIC.length + size.width; i + 2 < headerEnd; i += 1) {
    if (bytes[i] !== 0x42 || bytes[i + 1] !== 0x82) continue;
    const length = readVint(bytes, i + 2);
    if (!length) return null;
    const start = i + 2 + length.width;
    if (start + length.value > bytes.length) return null;
    let text = '';
    for (let j = start; j < start + length.value; j += 1) {
      if (bytes[j] === 0) break; // EBML strings may be NUL-padded
      text += String.fromCharCode(bytes[j]!);
    }
    return text;
  }
  return null;
}

export function sniffVideo(bytes: Uint8Array): SniffedVideo {
  if (ascii(bytes, 4, 'ftyp')) {
    return ascii(bytes, 8, 'qt  ') ? { ok: false, reason: 'quicktime' } : accepted('video/mp4');
  }

  if (QUICKTIME_LEAD_ATOMS.some(atom => ascii(bytes, 4, atom))) {
    return { ok: false, reason: 'quicktime' };
  }

  if (EBML_MAGIC.every((byte, i) => bytes[i] === byte)) {
    return ebmlDocType(bytes) === 'webm'
      ? accepted('video/webm')
      : { ok: false, reason: 'unrecognized' };
  }

  return { ok: false, reason: 'unrecognized' };
}

/* ────────────────────────────────────────────────────────────────────────────────
   PDF (prompt 27)
   ──────────────────────────────────────────────────────────────────────────────── */

/**
 * How many leading bytes the PDF sniff reads: the window in which the header may sit.
 *
 * The file-header clause of the specification (ISO 32000, §7.5.2) puts `%PDF-` first; Acrobat's
 * implementation notes (PDF Reference, Annex H) and pdf.js accept it anywhere in the first
 * 1024 bytes, because some generators and mail gateways really do prepend junk. Accepting
 * what readers open, and nothing they would not, is the rule; so the header is looked for in
 * the first 1024 bytes and no further.
 */
export const PDF_SNIFF_BYTES = 1024;

export type SniffedPdf =
  { ok: true; type: AcceptedPdfType; extension: string } | { ok: false; reason: 'unrecognized' };

const PDF_HEADER = '%PDF-';

/**
 * Is this a PDF? `%PDF-` within the first `PDF_SNIFF_BYTES` bytes, or no.
 *
 * It proves the HEADER, not the document: a file can open with `%PDF-` and be broken after
 * it, and nothing short of parsing the cross-reference table — which can be at the very end —
 * would say so. That is fine: pdf.js on the public page is the parser, and a PDF it cannot
 * draw shows the viewer's error state with the download link still there.
 */
export function sniffPdf(bytes: Uint8Array): SniffedPdf {
  const end = Math.min(bytes.length, PDF_SNIFF_BYTES) - PDF_HEADER.length;
  for (let offset = 0; offset <= end; offset += 1) {
    if (ascii(bytes, offset, PDF_HEADER)) {
      return {
        ok: true,
        type: 'application/pdf',
        extension: ACCEPTED_PDF_TYPES['application/pdf'].extension,
      };
    }
  }
  return { ok: false, reason: 'unrecognized' };
}
