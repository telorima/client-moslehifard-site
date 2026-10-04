// src/modules/dashboard/components/VideoUploadField.tsx
/**
 * THE VIDEO UPLOADER (prompt 26) — `ImageUploadField`'s shape, for `/api/uploads/video`.
 *
 * Everything that field's header argues applies here unchanged, and this one follows it:
 *  - A `form/` tier field whose VALUE is the stored path as a string (`''` = none), owned by
 *    react-hook-form, so `FormButton`'s `isValid` sees it. The file is uploaded the moment
 *    it is chosen; the form never holds a `File`.
 *  - The picker is a real `<input type="file">`, `sr-only` and focusable, with a real label
 *    styled as the button — the keyboard path. The drop zone is an enhancement over it.
 *  - The request is `useUploadRequest`, shared with the image field: XHR with a REAL
 *    percentage, abort on replace, failures through `ResultRegion` by status. A 422 carries
 *    `{ video: [...] }`, the QuickTime refusal included.
 *
 * ═══ THE PREVIEW IS THE STORED FILE, NEVER A BLOB ═════════════════════════════════
 * While the file uploads the field shows its NAME and the percentage, nothing else. Once it
 * lands, the preview is a small `<video>` of `/api/media/<stored path>` — the round trip is
 * part of what the owner sees, which is the image field's stored-URL-not-blob rule. It
 * also proves the server's Range answer works: `preload="metadata"` fetches the first bytes
 * and the index, and the controls can seek. A blob would play whether or not the disk ever
 * received the file.
 *
 * ═══ THE PREVIEW STOPS WHEN THE PAGE IS LEFT (prompt 33) ═════════════════════════
 * Its own component, `StoredVideoPreview`, so it can hold the element in a ref for
 * `usePauseOnLeave`: an editor page navigated away from is hidden by `<Activity>`, not
 * unmounted, and a preview left playing was heard on the next dashboard page — exactly the
 * public player's problem, with the same fix.
 */
'use client';
import { useId, useRef, useState } from 'react';
import { usePauseOnLeave } from '@/common/hooks/usePauseOnLeave';
import { useFormContext, type FieldValues, type Path } from 'react-hook-form';
import { Button } from '@/common/components/ds';
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/common/components/form';
import {
  MAX_VIDEO_UPLOAD_BYTES,
  mediaUrl,
  VIDEO_ACCEPT_ATTRIBUTE,
} from '@/common/constants/uploads';
import type { UploadedVideo } from '@/common/schemas/video';
import { ResultRegion } from './ResultRegion';
import { formatBytes, useUploadRequest } from './useUploadRequest';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

export interface VideoUploadFieldProps<TValues extends FieldValues> {
  /** Holds the stored path as a string; `''` means no video. */
  name: Path<TValues>;
  label: React.ReactNode;
  description?: React.ReactNode;
  required?: boolean;
  /** Names the controls in a list of many. */
  itemLabel?: string;
}

export function VideoUploadField<TValues extends FieldValues>({
  name,
  label,
  description,
  required,
  itemLabel: itemLabelProp,
}: VideoUploadFieldProps<TValues>) {
  const { tr, num } = useDashboardIntl();
  const itemLabel = itemLabelProp ?? tr('video');
  const form = useFormContext<TValues>();
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { phase, begin, abort } = useUploadRequest<UploadedVideo>({
    endpoint: '/api/uploads/video',
    maxBytes: MAX_VIDEO_UPLOAD_BYTES,
  });

  return (
    <FormField
      name={name}
      control={form.control}
      render={({ field }) => {
        const storedPath = typeof field.value === 'string' ? field.value : '';

        const beginUpload = (file: File) =>
          begin(file, data => {
            // Validate AND dirty, for the reason `ImageUploadField` gives: without either the
            // submit button stays disabled on a valid record.
            field.onChange(data.path);
            form.setValue(name, data.path as never, { shouldValidate: true, shouldDirty: true });
          });

        const clear = () => {
          abort();
          form.setValue(name, '' as never, { shouldValidate: true, shouldDirty: true });
          if (inputRef.current) inputRef.current.value = '';
        };

        const uploading = phase.kind === 'uploading';

        return (
          <FormItem>
            <FormLabel required={required}>{label}</FormLabel>
            {description && <FormDescription>{description}</FormDescription>}

            {/* The drop target — not the control; see `ImageUploadField`. */}
            <div
              onDragOver={event => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={event => {
                event.preventDefault();
                setDragging(false);
                const file = event.dataTransfer.files[0];
                if (file) beginUpload(file);
              }}
              data-dragging={dragging || undefined}
              className="flex flex-col gap-3 border border-dashed border-rule p-3 transition-colors duration-[var(--d-xs)] ease-out-kavan data-[dragging]:border-a-1"
            >
              <div className="flex flex-col items-start gap-3 sm:flex-row">
                {/* 16:9, the shape of nearly every video an owner will export. */}
                <div className="relative aspect-video w-56 max-w-full shrink-0 overflow-hidden border border-rule bg-s-1">
                  {storedPath && !uploading ? (
                    <StoredVideoPreview
                      key={storedPath}
                      src={mediaUrl(storedPath)}
                      label={tr('Uploaded {item}', { item: itemLabel })}
                    />
                  ) : (
                    <span className="flex size-full items-center justify-center p-2 text-center text-fs-xs tracking-mid-kavan break-all text-t-xlo uppercase">
                      {uploading ? phase.fileName : tr('No {item}', { item: itemLabel })}
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-col items-start gap-2">
                  {/* THE KEYBOARD PATH — see `ImageUploadField`. */}
                  <input
                    ref={inputRef}
                    id={inputId}
                    type="file"
                    accept={VIDEO_ACCEPT_ATTRIBUTE}
                    className="peer sr-only"
                    disabled={uploading}
                    onChange={event => {
                      const file = event.target.files?.[0];
                      if (file) beginUpload(file);
                    }}
                  />
                  <label
                    htmlFor={inputId}
                    className="inline-flex h-control cursor-pointer items-center border border-rule px-4 text-fs-xs tracking-mid-kavan text-t-md uppercase transition-colors duration-[var(--d-xs)] ease-out-kavan peer-focus-visible:outline-1 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-a-1 peer-disabled:cursor-not-allowed peer-disabled:opacity-disabled hover:border-rule-md hover:text-t-hi"
                  >
                    {storedPath
                      ? tr('Replace {item}', { item: itemLabel })
                      : tr('Choose {item}', { item: itemLabel })}
                  </label>

                  {/*
                    A video can take minutes to send, so an upload in flight can be CANCELLED —
                    which only aborts the request and keeps whatever the field held before.
                    Remove clears the stored path, as on the image field.
                  */}
                  {uploading ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      type="button"
                      onClick={() => {
                        abort();
                        if (inputRef.current) inputRef.current.value = '';
                      }}
                    >
                      {tr('Cancel upload')}
                    </Button>
                  ) : (
                    storedPath && (
                      <Button variant="ghost" size="sm" type="button" onClick={clear}>
                        {tr('Remove')}
                      </Button>
                    )
                  )}

                  <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
                    {tr(
                      'Drop a video here, or use the button. MP4 or WebM, up to {limit}. MP4 with H.264 video and AAC audio plays in every browser.',
                      { limit: formatBytes(MAX_VIDEO_UPLOAD_BYTES, tr) },
                    )}
                  </p>

                  {uploading && (
                    /* A REAL percentage — see `ImageUploadField`. */
                    <div className="flex w-full items-center gap-2">
                      <progress
                        className="h-1 w-32"
                        max={100}
                        value={phase.percent}
                        aria-label={tr('Uploading {item}', { item: itemLabel })}
                      />
                      <span aria-hidden className="text-fs-xs text-t-xlo">
                        {num(phase.percent)}%
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {phase.kind === 'failed' && (
                <ResultRegion error={phase.error} message={phase.message} />
              )}
            </div>

            <FormMessage />
          </FormItem>
        );
      }}
    />
  );
}

/** The stored file, muted, with native controls; paused when its page is left. */
function StoredVideoPreview({ src, label }: { src: string; label: string }) {
  const video = useRef<HTMLVideoElement>(null);
  usePauseOnLeave(video);
  return (
    <video
      ref={video}
      src={src}
      preload="metadata"
      muted
      controls
      playsInline
      aria-label={label}
      className="size-full object-contain"
    />
  );
}
