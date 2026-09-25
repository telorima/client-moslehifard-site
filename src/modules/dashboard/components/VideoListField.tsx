// src/modules/dashboard/components/VideoListField.tsx
/**
 * The ordered video editor (prompt 26): a list of videos, each with an optional poster and
 * an optional caption in each language, in the order the entry's page plays them.
 *
 * Modelled on `GalleryField`, and its header's three arguments hold here unchanged:
 *
 *  - ONE LIST. The column is already one array (`media.videos`), so there is no pair of
 *    columns to split into — a row carries the video, its poster and both captions.
 *  - ORDER IS PART OF THE RECORD, SO THE DROP IS LOCAL. The same `SortableList` the tables
 *    use, with `commit.to === 'form'`: a drop calls `useFieldArray`'s `move` and posts
 *    nothing, and the order is written by the record's own save. Reordering then cancelling
 *    leaves the stored order alone. The drag handle's keyboard protocol and its
 *    announcements are the tables' own.
 *  - AN EMPTY ROW IS AN INVALID ROW, ON PURPOSE. "Add video" appends a row with no path and
 *    `videoFormItemSchema` refuses it, so the save stays disabled until a file is uploaded
 *    into it or it is removed. The row's uploader is therefore marked required.
 *
 * The POSTER is an ordinary `ImageUploadField` (`/api/uploads`, an image path), optional; the
 * CAPTIONS are a `LocaleFieldPair`, optional in both languages, and nothing is copied from
 * one to the other.
 */
'use client';
import { useFieldArray, useFormContext, type FieldValues, type Path } from 'react-hook-form';
import { Button } from '@/common/components/ds';
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/common/components/form';
import type { VideoFormItem } from '../schemas/video';
import { ImageUploadField } from './ImageUploadField';
import { LocaleFieldPair } from './LocaleFieldPair';
import { SortableDragHandle, SortableList } from './SortableList';
import { VideoUploadField } from './VideoUploadField';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

export interface VideoListFieldProps<TValues extends FieldValues> {
  name: Path<TValues>;
  label: React.ReactNode;
  description?: React.ReactNode;
}

const EMPTY_ROW: VideoFormItem = { path: '', poster: '', captionEn: '', captionFa: '' };

export function VideoListField<TValues extends FieldValues>({
  name,
  label,
  description,
}: VideoListFieldProps<TValues>) {
  const { tr } = useDashboardIntl();
  const form = useFormContext<TValues>();
  const { fields, append, remove, move } = useFieldArray({
    control: form.control,
    name: name as never,
  });

  return (
    <FormField
      name={name}
      control={form.control}
      render={() => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          {description && <FormDescription>{description}</FormDescription>}

          <div className="flex flex-col gap-4">
            {fields.length === 0 && (
              <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
                {tr('No videos yet. The page shows no Videos section until one is added.')}
              </p>
            )}

            <SortableList<string>
              id={`videos-${String(name)}`}
              variant="block"
              itemNoun={tr('video')}
              commit={{ to: 'form', move: (from, to) => move(from, to) }}
              items={fields.map((field, index) => ({
                id: field.id,
                // Names the POSITION: a row has no title of its own.
                name: tr('video {number}', { number: index + 1 }),
                className: 'flex flex-col gap-4 border border-rule bg-s-1 p-3',
                children: (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
                        {tr('Video {number}', { number: index + 1 })}
                      </p>
                      <div className="flex items-center gap-1">
                        <SortableDragHandle />
                        <Button
                          variant="ghost"
                          size="sm"
                          type="button"
                          onClick={() => remove(index)}
                          aria-label={tr('Remove video {number}', { number: index + 1 })}
                        >
                          {tr('Remove')}
                        </Button>
                      </div>
                    </div>

                    <VideoUploadField<TValues>
                      name={`${name}.${index}.path` as Path<TValues>}
                      label={tr('Video {number} file', { number: index + 1 })}
                      itemLabel={tr('video')}
                      // Unconditional: a row with no video fails its own schema.
                      required
                    />

                    <ImageUploadField<TValues>
                      name={`${name}.${index}.poster` as Path<TValues>}
                      label={tr('Poster')}
                      itemLabel={tr('poster')}
                      description={tr(
                        'Optional. The picture shown before the video plays. Without one, most browsers show the first frame and Safari on an iPhone shows a dark frame.',
                      )}
                    />

                    <LocaleFieldPair<TValues>
                      label={tr('Caption')}
                      en={`${name}.${index}.captionEn` as Path<TValues>}
                      fa={`${name}.${index}.captionFa` as Path<TValues>}
                      description={tr(
                        'Optional in both languages. Shown under the video, on that language’s page only.',
                      )}
                    />
                  </>
                ),
              }))}
            />
          </div>

          <Button
            variant="ghost"
            size="sm"
            type="button"
            onClick={() => append(EMPTY_ROW as never)}
            className="self-start"
          >
            {tr('Add video')}
          </Button>

          {/* A server 422 about any row collapses onto the top-level `videos` key. */}
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
