// src/modules/dashboard/components/useUploadRequest.ts
/**
 * ONE UPLOAD IN FLIGHT, WITH A REAL PERCENTAGE — extracted from `ImageUploadField` in prompt
 * 26 so the video field posts exactly the same way, to a different endpoint.
 *
 * What moved here unchanged, and why each piece exists (the reasoning is `ImageUploadField`'s
 * header, which still describes the control):
 *
 *  - `XMLHttpRequest`, not `fetch`: `upload.onprogress` is the only real progress signal a
 *    browser exposes, and `references/07-forms.md` §6 says the alternative is an
 *    indeterminate state, never a fake bar. The body IS the file — no multipart.
 *  - The client-side size check, as FEEDBACK: the endpoint enforces the same number while
 *    streaming; refusing here saves a round trip that would end in a 413.
 *  - ABORT-ON-REPLACE: a second file chosen while the first uploads aborts the first, or the
 *    two responses land in either order and the field keeps the replaced file's path.
 *  - Branching on the STATUS, never on the sentence. 401 has its own copy (reload and sign
 *    in); everything else goes through `mapError`, which reads the envelope's first field
 *    message — `{ image: [...] }` or `{ video: [...] }` alike, so the key needs no parameter.
 *  - The object URL of a local preview, revoked when the upload leaves `uploading` and on
 *    unmount. Only the image field asks for one: a video is never played from a blob.
 *
 * The caller owns the FORM: `begin(file, onUploaded)` hands back the endpoint's `data`, and
 * the field writes the path into react-hook-form itself.
 */
'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { mapError, type NormalizedError } from '@/common/errors';
import type { ActionResult } from '@/common/services/action-result';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';
import type { DashboardIntl } from '../i18n/translate';

export type UploadPhase =
  | { kind: 'idle' }
  | {
      kind: 'uploading';
      percent: number;
      /** The chosen file's own name — shown while it uploads, never stored. */
      fileName: string;
      /** An object URL for the file, when the caller asked for one. */
      localPreview: string | null;
    }
  | { kind: 'failed'; error: NormalizedError | null; message: string | null };

export interface UploadRequestOptions {
  /** `/api/uploads` or `/api/uploads/video`. */
  endpoint: string;
  /** The endpoint's own cap, from `common/constants/uploads`. */
  maxBytes: number;
  /** Make a local object-URL preview while the file uploads. Images only. */
  localPreview?: boolean;
}

export function useUploadRequest<T>({ endpoint, maxBytes, localPreview }: UploadRequestOptions) {
  const { tr } = useDashboardIntl();
  const [phase, setPhase] = useState<UploadPhase>({ kind: 'idle' });
  const requestRef = useRef<XMLHttpRequest | null>(null);

  // An object URL is leaked memory until it is revoked, and a stale one renders the PREVIOUS
  // file. Revoked when the phase leaves `uploading` and on unmount.
  useEffect(() => {
    const url = phase.kind === 'uploading' ? phase.localPreview : null;
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [phase]);

  useEffect(() => () => requestRef.current?.abort(), []);

  const abort = useCallback(() => {
    requestRef.current?.abort();
    setPhase({ kind: 'idle' });
  }, []);

  const begin = useCallback(
    (file: File, onUploaded: (data: T) => void) => {
      if (file.size > maxBytes) {
        setPhase({
          kind: 'failed',
          error: null,
          message: tr('That file is {size}. The limit is {limit}.', {
            size: formatBytes(file.size, tr),
            limit: formatBytes(maxBytes, tr),
          }),
        });
        return;
      }

      requestRef.current?.abort();
      setPhase({
        kind: 'uploading',
        percent: 0,
        fileName: file.name,
        localPreview: localPreview ? URL.createObjectURL(file) : null,
      });

      const request = new XMLHttpRequest();
      requestRef.current = request;
      request.open('POST', endpoint);
      request.responseType = 'json';

      request.upload.addEventListener('progress', event => {
        if (!event.lengthComputable) return;
        setPhase(current =>
          current.kind === 'uploading'
            ? { ...current, percent: Math.round((event.loaded / event.total) * 100) }
            : current,
        );
      });

      request.addEventListener('load', () => {
        requestRef.current = null;
        const result = request.response as ActionResult<T> | null;

        if (result?.ok) {
          onUploaded(result.data);
          setPhase({ kind: 'idle' });
          return;
        }

        const status = result && !result.ok ? result.status : request.status;
        const body = result && !result.ok ? result.body : undefined;
        if (status === 401) {
          setPhase({
            kind: 'failed',
            error: null,
            message: 'Your session has expired. Reload the page and sign in again.',
          });
          return;
        }
        setPhase({ kind: 'failed', error: mapError({ status, body }), message: null });
      });

      request.addEventListener('error', () => {
        requestRef.current = null;
        // `status: 0` — the request never reached the server. `mapError` refuses to show a
        // status-0 body for exactly this case and answers with the network sentence.
        setPhase({ kind: 'failed', error: mapError({ status: 0 }), message: null });
      });

      request.addEventListener('abort', () => {
        requestRef.current = null;
      });

      // No hand-set `Content-Type`: the browser sets it from the `File`, and the endpoint
      // ignores it anyway and sniffs the bytes.
      request.send(file);
    },
    [endpoint, maxBytes, localPreview, tr],
  );

  return { phase, begin, abort };
}

/** `8388608` -> `8 MB`. One decimal below 10 MB, because "8.4 MB" is more use than "8 MB". */
export function formatBytes(bytes: number, tr: DashboardIntl['tr']): string {
  const megabytes = bytes / (1024 * 1024);
  const value = megabytes < 10 ? Math.round(megabytes * 10) / 10 : Math.round(megabytes);
  // Through `tr` so the unit is a word in the interface's script: a Latin "MB" beside
  // Persian digits is reordered by the bidi algorithm into "MB 8".
  return tr('{size} MB', { size: value });
}
