// src/modules/dashboard/schemas/video.ts
/**
 * The video half of the media editor (prompt 26): what the form holds per row, and the two
 * conversions between that and the `videos` column. The image half is `./image`, and this
 * file follows it.
 *
 * ─── A ROW WITH NO VIDEO IS AN INVALID ROW ────────────────────────────────────────
 * "Add video" appends a row with an empty path, and `videoFormItemSchema.path` refuses it —
 * the rule an empty gallery row follows (`GalleryField`'s header), for the same reason: the
 * alternative needs somewhere outside the form to hold a file that belongs to no row yet,
 * and `isValid` cannot see state outside the form.
 *
 * The POSTER and both CAPTIONS are optional. A poster is an image path or `''`; a caption is
 * shown on its own language's page when there is one and nothing is borrowed from the other.
 * A poster needs no alt text: the player is named by the entry's title, and the poster is
 * the frame shown before play, not a picture in its own right.
 */
import { z } from 'zod';
import { STORED_VIDEO_PATH_PATTERN } from '@/common/constants/uploads';
import type { VideoItem, VideoItemWrite } from '@/common/schemas/video';
import { imagePathField, toNullablePath } from './image';

/** One video row, as react-hook-form holds it: strings throughout, `''` for "none". */
export const videoFormItemSchema = z.object({
  path: z.string().regex(STORED_VIDEO_PATH_PATTERN, 'That is not an uploaded video path.'),
  poster: imagePathField,
  captionEn: z.string(),
  captionFa: z.string(),
});

export type VideoFormItem = z.infer<typeof videoFormItemSchema>;

export const videosField = z.array(videoFormItemSchema);

/** The form's rows -> the column, in order. An empty poster is `null`, not `''`. */
export function toVideoColumn(items: readonly VideoFormItem[]): VideoItemWrite[] {
  return items.map(item => ({
    path: item.path,
    poster: toNullablePath(item.poster),
    captionEn: item.captionEn,
    captionFa: item.captionFa,
  }));
}

/** The column -> the edit form's rows. An item whose stored path did not read is dropped. */
export function toVideoFormItems(items: readonly VideoItem[]): VideoFormItem[] {
  return items.flatMap(item =>
    item.path
      ? [
          {
            path: item.path,
            poster: item.poster ?? '',
            captionEn: item.captionEn,
            captionFa: item.captionFa,
          },
        ]
      : [],
  );
}
