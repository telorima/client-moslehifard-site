// @vitest-environment node
/**
 * The video sniff (prompt 26), and the three things it exists to tell apart: a real MP4 or
 * WebM, a QuickTime `.mov` the owner should re-export, and a file that is not a video at
 * all however it is named.
 *
 * The headers are hand-assembled, like `lib/images`' fixtures: the repository ships no
 * media files, and these are the exact bytes an encoder writes at the start of each
 * container.
 */
import { describe, expect, it } from 'vitest';
import { sniffPdf, sniffVideo } from '../sniff';

const bytes = (...parts: Array<string | number[]>) =>
  new Uint8Array(
    parts.flatMap(part => (typeof part === 'string' ? [...part].map(c => c.charCodeAt(0)) : part)),
  );

/** An ISO-BMFF `ftyp` box: size, `ftyp`, major brand, minor version, one compatible brand. */
const ftyp = (brand: string) => bytes([0, 0, 0, 20], 'ftyp', brand, [0, 0, 2, 0], 'isom');

/**
 * An EBML header: the magic, a one-byte size, then EBMLVersion (`42 86`, 1) and DocType
 * (`42 82`, a one-byte length and the text) — the leading bytes of every WebM file.
 */
function ebml(docType: string): Uint8Array {
  const children = bytes([0x42, 0x86, 0x81, 0x01], [0x42, 0x82, 0x80 | docType.length], docType);
  return bytes([0x1a, 0x45, 0xdf, 0xa3, 0x80 | children.length], [...children]);
}

describe('sniffVideo — accepted', () => {
  it.each(['isom', 'mp42', 'mp41', 'avc1', 'iso5'])('reads an MP4 with major brand %s', brand => {
    expect(sniffVideo(ftyp(brand))).toEqual({ ok: true, type: 'video/mp4', extension: 'mp4' });
  });

  it('reads a WebM by its EBML DocType', () => {
    expect(sniffVideo(ebml('webm'))).toEqual({ ok: true, type: 'video/webm', extension: 'webm' });
  });
});

describe('sniffVideo — refused', () => {
  it('names a QuickTime .mov by its major brand, so the owner is told to export an MP4', () => {
    expect(sniffVideo(ftyp('qt  '))).toEqual({ ok: false, reason: 'quicktime' });
  });

  it('names an old-style QuickTime file with no ftyp at all the same way', () => {
    expect(sniffVideo(bytes([0, 0, 0, 8], 'wide', [0, 0, 0, 8], 'mdat'))).toEqual({
      ok: false,
      reason: 'quicktime',
    });
  });

  it('refuses a Matroska .mkv — EBML, but not WebM', () => {
    expect(sniffVideo(ebml('matroska'))).toEqual({ ok: false, reason: 'unrecognized' });
  });

  it('refuses a text file renamed .mp4 — the attack the sniff exists for', () => {
    expect(sniffVideo(bytes('These are my lecture notes, not a video.'))).toEqual({
      ok: false,
      reason: 'unrecognized',
    });
  });

  it('refuses an image', () => {
    expect(sniffVideo(bytes([0xff, 0xd8, 0xff, 0xe0, 0, 16], 'JFIF'))).toEqual({
      ok: false,
      reason: 'unrecognized',
    });
  });

  it('refuses a truncated header without reading past the buffer', () => {
    expect(sniffVideo(bytes([0, 0, 0], 'ft'))).toEqual({ ok: false, reason: 'unrecognized' });
    expect(sniffVideo(bytes([0x1a, 0x45, 0xdf, 0xa3]))).toEqual({
      ok: false,
      reason: 'unrecognized',
    });
    expect(sniffVideo(new Uint8Array(0))).toEqual({ ok: false, reason: 'unrecognized' });
  });
});

/**
 * The PDF sniff (prompt 27): `%PDF-` within the first 1024 bytes, which is where every reader
 * looks for it — the specification lets junk precede the header, and some generators do.
 */
describe('sniffPdf', () => {
  const ACCEPTED = { ok: true, type: 'application/pdf', extension: 'pdf' };
  const REFUSED = { ok: false, reason: 'unrecognized' };

  it('reads a real header at offset 0', () => {
    expect(sniffPdf(bytes('%PDF-1.7', [0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]))).toEqual(
      ACCEPTED,
    );
  });

  it('reads a header preceded by 100 bytes of junk, as the specification allows', () => {
    expect(sniffPdf(bytes(new Array<number>(100).fill(0x20), '%PDF-1.4\n'))).toEqual(ACCEPTED);
  });

  it('refuses a header that starts past the first 1024 bytes', () => {
    expect(sniffPdf(bytes(new Array<number>(1024).fill(0x20), '%PDF-1.4\n'))).toEqual(REFUSED);
  });

  it('refuses a text file renamed .pdf', () => {
    expect(sniffPdf(bytes('These are my notes about the handle, saved as notes.pdf.'))).toEqual(
      REFUSED,
    );
  });

  it('refuses a JPEG renamed .pdf', () => {
    expect(sniffPdf(bytes([0xff, 0xd8, 0xff, 0xe0, 0, 16], 'JFIF'))).toEqual(REFUSED);
  });

  it('refuses an empty buffer and a truncated header without reading past the end', () => {
    expect(sniffPdf(new Uint8Array(0))).toEqual(REFUSED);
    expect(sniffPdf(bytes('%PDF'))).toEqual(REFUSED);
  });
});
