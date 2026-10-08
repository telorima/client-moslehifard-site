// src/common/components/pdf/index.ts
/**
 * The PDF viewer — react-pdf (pdf.js), wrapped once (prompt 27).
 *
 * `PdfViewer` is the only export: a client shell that loads the document with
 * `next/dynamic(…, { ssr: false })`, so the server never evaluates pdf.js. react-pdf and
 * pdfjs-dist are reached from nowhere else, so their version, the worker and the asset URLs
 * each have one place to change — the pattern `common/components/lightbox/` and
 * `common/components/video/` set.
 */
export { PdfViewer, type PdfViewerProps } from './PdfViewer';
