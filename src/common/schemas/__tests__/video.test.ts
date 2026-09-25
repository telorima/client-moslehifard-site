// @vitest-environment node
/**
 * `media.videos` (prompt 26) — the ban at the foot of AGENTS.md, pinned for this column BY
 * NAME, the way `image.test.ts` pins the galleries.
 *
 * Migration 0009 is an `ALTER TABLE media ADD videos text` with no default, so every media
 * row that predates it holds NULL. `jsonArray` degrades what it cannot read to `[]` on
 * purpose — which is exactly how a section of a page disappears with the gate green if the
 * leaf is declared wrong. So these read through `mediaRowSchema.shape.videos`, the column as
 * the repository actually parses it, not through `videosColumn` in the abstract.
 */
import { describe, expect, it } from 'vitest';
import { mediaCreateSchema, mediaRowSchema, toLocaleMedia } from '../media';
import { toLocaleVideos, videoItemWriteSchema } from '../video';

const VIDEO = '2026/09/0123456789abcdef0123456789abcdef.mp4';
const WEBM = '2026/09/11111111111111111111111111111111.webm';
const POSTER = '2026/09/22222222222222222222222222222222.jpg';

describe('media.videos — a column added to rows that predate it', () => {
  const column = mediaRowSchema.shape.videos;

  it('reads NULL — the state of every existing row — as no videos, not a failed row', () => {
    expect(column.parse(null)).toEqual([]);
  });

  it('reads junk JSON as no videos rather than throwing', () => {
    expect(column.parse('{not json')).toEqual([]);
    expect(column.parse('"a string"')).toEqual([]);
  });

  it('reads an item with MISSING keys — a key added later — with empty values', () => {
    // Only `path` stored: the poster and both captions read as their empty spellings, so a
    // key added to this object in a later prompt cannot blank the section.
    expect(column.parse(JSON.stringify([{ path: VIDEO }]))).toEqual([
      { path: VIDEO, poster: null, captionEn: '', captionFa: '' },
    ]);
  });

  it('reads a real stored list back, in order', () => {
    const stored = JSON.stringify([
      { path: VIDEO, poster: POSTER, captionEn: 'The lecture', captionFa: 'سخنرانی' },
      { path: WEBM, poster: null, captionEn: '', captionFa: '' },
    ]);
    const parsed = column.parse(stored);
    expect(parsed.map(item => item.path)).toEqual([VIDEO, WEBM]);
    expect(parsed[0]).toMatchObject({ poster: POSTER, captionFa: 'سخنرانی' });
  });

  it('degrades a path that is not a generated VIDEO path to null, keeping its siblings', () => {
    const parsed = column.parse(
      JSON.stringify([
        { path: '../../etc/passwd' },
        { path: POSTER }, // an IMAGE path in a video slot
        { path: VIDEO },
      ]),
    );
    expect(parsed.map(item => item.path)).toEqual([null, null, VIDEO]);
  });

  it('parses a whole media row whose videos column is NULL', () => {
    const row = {
      id: 1,
      slug: 'a-lecture',
      projectSlug: null,
      sortOrder: 0,
      titleEn: 'A lecture',
      titleFa: 'یک سخنرانی',
      blurbEn: '',
      blurbFa: '',
      excerptEn: '',
      excerptFa: '',
      contextEn: '',
      contextFa: '',
      coverImage: null,
      coverAltEn: null,
      coverAltFa: null,
      galleryEn: null,
      galleryFa: null,
      credits: null,
      filters: null,
      videos: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    const parsed = mediaRowSchema.parse(row);
    expect(parsed.videos).toEqual([]);
    expect(toLocaleMedia(parsed, 'en').videos).toEqual([]);
  });
});

describe('toLocaleVideos', () => {
  const items = [
    { path: VIDEO, poster: POSTER, captionEn: 'The lecture', captionFa: 'سخنرانی' },
    { path: null, poster: null, captionEn: 'Unreadable', captionFa: '' },
    { path: WEBM, poster: null, captionEn: 'Only in English', captionFa: '' },
  ];

  it('answers playable URLs, in order, dropping an item with no path', () => {
    expect(toLocaleVideos('en', items)).toEqual([
      { src: `/api/media/${VIDEO}`, poster: `/api/media/${POSTER}`, caption: 'The lecture' },
      { src: `/api/media/${WEBM}`, poster: null, caption: 'Only in English' },
    ]);
  });

  it('takes the caption of THIS locale and borrows nothing from the other', () => {
    expect(toLocaleVideos('fa', items).map(video => video.caption)).toEqual(['سخنرانی', '']);
  });
});

describe('the write side', () => {
  it('accepts a stored video with a stored image poster', () => {
    expect(
      videoItemWriteSchema.safeParse({ path: VIDEO, poster: POSTER, captionEn: '', captionFa: '' })
        .success,
    ).toBe(true);
  });

  it('refuses an IMAGE path as the video, and a VIDEO path as the poster', () => {
    expect(
      videoItemWriteSchema.safeParse({ path: POSTER, poster: null, captionEn: '', captionFa: '' })
        .success,
    ).toBe(false);
    expect(
      videoItemWriteSchema.safeParse({ path: VIDEO, poster: WEBM, captionEn: '', captionFa: '' })
        .success,
    ).toBe(false);
  });

  it('refuses an unknown key on an item', () => {
    expect(
      videoItemWriteSchema.safeParse({
        path: VIDEO,
        poster: null,
        captionEn: '',
        captionFa: '',
        autoplay: true,
      }).success,
    ).toBe(false);
  });

  it('is a required list on the media create schema', () => {
    expect(mediaCreateSchema.shape.videos.safeParse(undefined).success).toBe(false);
    expect(mediaCreateSchema.shape.videos.safeParse([]).success).toBe(true);
  });
});
