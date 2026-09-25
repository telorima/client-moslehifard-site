// src/modules/dashboard/components/PdfUploadField.tsx
/**
 * THE PDF UPLOADER (prompt 27) — `VideoUploadField`'s shape, for `/api/uploads/pdf`.
 *
 * Everything `ImageUploadField`'s header argues applies here unchanged, and this follows it:
 *  - A `form/` tier field whose VALUE is the stored path as a string (`''` = none), owned by
 *    react-hook-form, so `FormButton`'s `isValid` sees it. The file is uploaded the moment it
 *    is chosen; the form never holds a `File`.
 *  - The picker is a real `<input type="file">`, `sr-only` and focusable, with a real label
 *    styled as the button — the keyboard path. The drop zone is an enhancement over it.
 *  - The request is `useUploadRequest`, shared with the image and video fields: XHR with a
 *    REAL percentage, abort on replace, failures through `ResultRegion` by status. A 422
 *    carries `{ pdf: ['That file is not a PDF.'] }`.
 *
 * ═══ THE PREVIEW IS A BADGE, NOT THE DOCUMENT ═════════════════════════════════════
 * The dashboard does not draw the PDF: pdf.js is the public page's, loaded there only, and a
 * second copy of it in the dashboard would buy nothing the owner cannot get from "Open PDF",
 * which opens the STORED file — `/api/media/<path>` — in a new tab. That link is the
 * stored-URL-not-blob rule of the image field: what opens is what the server kept.
 *
 * The SIZE beside the badge is the upload's answer when the file was just uploaded, and
 * otherwise the server's: a one-byte ranged GET whose `Content-Range` names the whole size.
 * A ranged GET rather than a HEAD, because `/api/media` answers HEAD by running GET, which
 * opens a read stream a HEAD never consumes; the one byte here is read to the end.
 */
'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { useFormContext, useWatch, type FieldValues, type Path } from 'react-hook-form';
import { Button } from '@/common/components/ds';
import {
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/common/components/form';
import { MAX_PDF_UPLOAD_BYTES, mediaUrl, PDF_ACCEPT_ATTRIBUTE } from '@/common/constants/uploads';
import type { UploadedPdf } from '@/common/schemas/pdf';
import { ResultRegion } from './ResultRegion';
import { formatBytes, useUploadRequest } from './useUploadRequest';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

export interface PdfUploadFieldProps<TValues extends FieldValues> {
  /** Holds the stored path as a string; `''` means no PDF. */
  name: Path<TValues>;
  label: React.ReactNode;
  description?: React.ReactNode;
}

export function PdfUploadField<TValues extends FieldValues>({
  name,
  label,
  description,
}: PdfUploadFieldProps<TValues>) {
  const { tr, num } = useDashboardIntl();
  const itemLabel = tr('PDF');
  const form = useFormContext<TValues>();
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  /** The stored file's size, for the path it was read for. */
  const [size, setSize] = useState<{ path: string; bytes: number } | null>(null);
  const { phase, begin, abort } = useUploadRequest<UploadedPdf>({
    endpoint: '/api/uploads/pdf',
    maxBytes: MAX_PDF_UPLOAD_BYTES,
  });

  const watched: unknown = useWatch({ control: form.control, name });
  const storedPath = typeof watched === 'string' ? watched : '';

  // A path whose size is not known yet — a saved record, opened again — asks the server.
  useEffect(() => {
    if (!storedPath || size?.path === storedPath) return;
    const controller = new AbortController();
    fetch(mediaUrl(storedPath), { headers: { Range: 'bytes=0-0' }, signal: controller.signal })
      .then(async response => {
        await response.arrayBuffer(); // one byte, read to the end so the server's stream closes
        const total = Number(response.headers.get('content-range')?.split('/')[1]);
        if (response.status === 206 && Number.isFinite(total)) {
          setSize({ path: storedPath, bytes: total });
        }
      })
      .catch(() => undefined); // no size is shown; the link still says whether the file is there
    return () => controller.abort();
  }, [storedPath, size?.path]);

  return (
    <FormField
      name={name}
      control={form.control}
      render={({ field }) => {
        const beginUpload = (file: File) =>
          begin(file, data => {
            setSize({ path: data.path, bytes: data.bytes });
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
        const stored = storedPath !== '' && !uploading;

        return (
          <FormItem>
            <FormLabel>{label}</FormLabel>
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
                {/* A page's shape — A4 portrait — holding the badge, never the document. */}
                <div className="flex aspect-[1/1.414] w-24 shrink-0 flex-col items-center justify-center gap-1 border border-rule bg-s-1 p-2 text-center">
                  {stored ? (
                    <>
                      <span className="border border-rule-md px-2 py-1 text-fs-xs tracking-mid-kavan text-t-hi uppercase">
                        {itemLabel}
                      </span>
                      {size?.path === storedPath && (
                        <span className="text-fs-xs text-t-lo">{formatBytes(size.bytes, tr)}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-fs-xs tracking-mid-kavan break-all text-t-xlo uppercase">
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
                    accept={PDF_ACCEPT_ATTRIBUTE}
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

                  {stored && (
                    <a
                      href={mediaUrl(storedPath)}
                      target="_blank"
                      rel="noopener"
                      className="text-fs-xs tracking-mid-kavan text-t-md uppercase underline underline-offset-4 hover:text-t-hi focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-a-1"
                    >
                      {tr('Open PDF')}
                    </a>
                  )}

                  {/* Cancel aborts an upload in flight and keeps the field; Remove clears it. */}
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
                      "Drop a PDF here, or use the button. Up to {limit}. Shown on the work's page in a viewer, with a download link.",
                      { limit: formatBytes(MAX_PDF_UPLOAD_BYTES, tr) },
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
