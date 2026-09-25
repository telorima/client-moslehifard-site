// @vitest-environment node
/**
 * The `Range` header, read against a file's size (prompt 26).
 *
 * `/api/media` answers what this decides, so a wrong answer here is a video that Safari
 * refuses to play or that no browser can seek. The cases are the ones a `<video>` actually
 * sends — `bytes=0-`, a bounded window, the MP4 index at the end as a suffix — plus the
 * malformed and multi-range headers the route must answer with the whole file.
 */
import { describe, expect, it } from 'vitest';
import { parseByteRange } from '../range';

const SIZE = 1000;

describe('parseByteRange — satisfiable', () => {
  it('reads a bounded range, both ends inclusive', () => {
    expect(parseByteRange('bytes=0-99', SIZE)).toEqual({ kind: 'partial', start: 0, end: 99 });
  });

  it('reads an open-ended range to the last byte — what a <video> sends first', () => {
    expect(parseByteRange('bytes=200-', SIZE)).toEqual({ kind: 'partial', start: 200, end: 999 });
  });

  it('reads a suffix as the LAST N bytes — how a player finds an MP4’s trailing index', () => {
    expect(parseByteRange('bytes=-100', SIZE)).toEqual({ kind: 'partial', start: 900, end: 999 });
  });

  it('answers the whole file for a suffix longer than the file', () => {
    expect(parseByteRange('bytes=-5000', SIZE)).toEqual({ kind: 'partial', start: 0, end: 999 });
  });

  it('clamps an end past the file to its last byte', () => {
    expect(parseByteRange('bytes=900-5000', SIZE)).toEqual({
      kind: 'partial',
      start: 900,
      end: 999,
    });
  });

  it('tolerates whitespace and the unit’s case', () => {
    expect(parseByteRange(' Bytes = 10-19 ', SIZE)).toEqual({
      kind: 'partial',
      start: 10,
      end: 19,
    });
  });

  it('reads the single last byte', () => {
    expect(parseByteRange('bytes=999-999', SIZE)).toEqual({
      kind: 'partial',
      start: 999,
      end: 999,
    });
  });
});

describe('parseByteRange — unsatisfiable (416)', () => {
  it('refuses a range that starts at the size', () => {
    expect(parseByteRange('bytes=1000-', SIZE)).toEqual({ kind: 'unsatisfiable' });
  });

  it('refuses a range that starts beyond the size', () => {
    expect(parseByteRange('bytes=5000-6000', SIZE)).toEqual({ kind: 'unsatisfiable' });
  });

  it('refuses a zero-length suffix', () => {
    expect(parseByteRange('bytes=-0', SIZE)).toEqual({ kind: 'unsatisfiable' });
  });

  it('refuses any range of an empty file', () => {
    expect(parseByteRange('bytes=0-', 0)).toEqual({ kind: 'unsatisfiable' });
    expect(parseByteRange('bytes=-10', 0)).toEqual({ kind: 'unsatisfiable' });
  });
});

describe('parseByteRange — ignored, so the whole file (200)', () => {
  it('answers the whole file when there is no header', () => {
    expect(parseByteRange(null, SIZE)).toEqual({ kind: 'full' });
  });

  it.each([
    ['another unit', 'items=0-5'],
    ['no unit at all', '0-99'],
    ['a reversed range', 'bytes=500-100'],
    ['letters', 'bytes=abc-def'],
    ['a bare dash', 'bytes=-'],
    ['an empty spec', 'bytes='],
    ['a negative start', 'bytes=--5'],
    ['a number past the safe integers', `bytes=${'9'.repeat(20)}-`],
  ])('ignores a malformed header — %s', (_label, header) => {
    expect(parseByteRange(header, SIZE)).toEqual({ kind: 'full' });
  });

  it('answers a MULTI-RANGE request with the whole file, on purpose', () => {
    // A `multipart/byteranges` body has no caller here: a <video> asks for one range at a
    // time. The RFC lets a server ignore a Range it will not honour.
    expect(parseByteRange('bytes=0-99,200-299', SIZE)).toEqual({ kind: 'full' });
  });
});
