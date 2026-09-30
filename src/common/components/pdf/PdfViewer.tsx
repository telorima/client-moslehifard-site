// src/common/components/pdf/PdfViewer.tsx
'use client';
/**
 * A stored PDF, drawn in place by pdf.js — the ONE export of `common/components/pdf/`
 * (prompt 27).
 *
 * ═══ CLIENT-ONLY, AND WHY THE DYNAMIC IMPORT IS HERE ══════════════════════════════
 * pdf.js needs a Web Worker, a `<canvas>` and `DOMMatrix`; the server has none of them. So
 * the document is `next/dynamic(() => import('./PdfDocument'), { ssr: false })`, and
 * Next 16 allows `ssr: false` ONLY inside a Client Component — hence this thin
 * `'use client'` shell, which a Server Component (`DesignPdf`) can render. The server
 * renders the `loading` fallback, the browser fetches the react-pdf chunk, and the first
 * page replaces the frame. The library's JavaScript is fetched only by a page that has a PDF.
 *
 * ═══ THE FALLBACK IS THE PAGE'S SHAPE ═════════════════════════════════════════════
 * `loading` is `PdfFrame` at A4 portrait (outlined, since prompt 31) with the loading label, and
 * `PdfDocument` shows the same frame until its first page is drawn — one box from the server
 * HTML to the first page, so nothing below it jumps. The label reaches the fallback through a
 * context, because `next/dynamic`'s `loading` receives no props from its caller.
 *
 * ═══ THE STRINGS ARRIVE AS PROPS ══════════════════════════════════════════════════
 * A client leaf takes no catalog (AGENTS.md, prompt 8): every word is in `labels`, resolved
 * by the Server Component that renders this. `labels.page` is a template, `{page} / {total}`,
 * filled here; digits are Persian through `faDigits` when `locale` is `fa`.
 *
 * react-pdf and pdfjs-dist are imported from THIS FOLDER ONLY (`PdfDocument.tsx`) — the
 * one-folder pattern of `common/components/lightbox/` and `common/components/video/`.
 */
import dynamic from 'next/dynamic';
import { createContext, useContext } from 'react';
import type { Locale } from '@/common/schemas/locale';
import { PdfFrame } from './PdfFrame';

export interface PdfViewerProps {
  /** `/api/media/<stored path>`. */
  src: string;
  /** The viewer's accessible name — the work's title. */
  title: string;
  labels: {
    loading: string;
    error: string;
    /** The arrow over the page's previous-page side — its `aria-label`. */
    previous: string;
    /** The arrow over the page's next-page side — its `aria-label`. */
    next: string;
    /** `{page} / {total}` — filled in by the viewer. */
    page: string;
    download: string;
    /** The reload button's `aria-label` (prompt 31), in the bar and on the error frame. */
    reload: string;
  };
  locale: Locale;
  /** The name the download link saves the file under, e.g. `brass-handle.pdf`. */
  fileName?: string;
}

const LoadingLabel = createContext('');

function Loading() {
  return <PdfFrame label={useContext(LoadingLabel)} />;
}

const PdfDocument = dynamic(() => import('./PdfDocument'), { ssr: false, loading: Loading });

export function PdfViewer(props: PdfViewerProps) {
  return (
    <LoadingLabel.Provider value={props.labels.loading}>
      <PdfDocument {...props} />
    </LoadingLabel.Provider>
  );
}
