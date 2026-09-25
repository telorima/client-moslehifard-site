// src/common/components/pdf/PdfDocument.tsx
'use client';
/**
 * The PDF itself: react-pdf (pdf.js) drawing ONE page at a time, fitted to the column, with
 * previous / next, a page counter and a download link (prompt 27).
 *
 * THIS IS THE ONLY MODULE THAT IMPORTS react-pdf, and it is only ever loaded by
 * `PdfViewer`'s `next/dynamic(…, { ssr: false })` — pdf.js needs a worker, a canvas and
 * `DOMMatrix`, none of which the server has, so the server never evaluates this file.
 *
 * ═══ THE WORKER IS SET HERE, AND ONLY HERE ════════════════════════════════════════
 * react-pdf's README: `GlobalWorkerOptions.workerSrc` must be assigned in the SAME module
 * that renders `<Document>`, or the library's own default can overwrite it depending on
 * module evaluation order. `new URL('pdfjs-dist/…', import.meta.url)` makes the bundler
 * emit the worker as a same-origin asset under `/_next/static/`; nothing is fetched from
 * unpkg or any CDN.
 *
 * ═══ THE OPTIONS ARE A MODULE CONSTANT ════════════════════════════════════════════
 * react-pdf compares `options` by identity with `suspense={false}`; an object literal in the
 * render would reload the document on every render. The three URLs point at the files
 * `scripts/copy-pdfjs-assets.mjs` copies into `public/pdfjs/` on `predev` / `prebuild`.
 * pdfjs-dist 6 has NO `isEvalSupported` option any more — its code contains no `eval` or
 * `new Function` path to disable — so it is not passed (the type would refuse it).
 *
 * ═══ ONE PAGE, NOT A SCROLL (prompt 27, D2) ═══════════════════════════════════════
 * A 60-page presentation stacked would hold 60 canvases; one page keeps memory flat and
 * matches a portfolio's "leaf through" reading. While the next page renders, the stage
 * keeps the previous page's height, so the controls under it do not jump.
 *
 * ═══ DIRECTION ════════════════════════════════════════════════════════════════════
 * The PAGE is never mirrored: it is a picture of paper, and its text layer is positioned
 * over the canvas in the page's own coordinates, so the stage is `dir="ltr"` in both
 * languages. The CONTROLS follow the page's language: on `/fa` "previous" sits at the
 * inline start — the right — and the arrow keys follow the buttons they sit beside, so
 * ArrowRight is "previous" there and ArrowLeft "next".
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/TextLayer.css';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import { Button } from '@/common/components/ds';
import { faDigits } from '@/common/i18n/digits';
import { PdfFrame } from './PdfFrame';
import type { PdfViewerProps } from './PdfViewer';

pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

/** Outside the component, per react-pdf's README — see the header. */
const OPTIONS = {
  cMapUrl: '/pdfjs/cmaps/',
  standardFontDataUrl: '/pdfjs/standard_fonts/',
  wasmUrl: '/pdfjs/wasm/',
};

export default function PdfDocument({ src, title, labels, locale, fileName }: PdfViewerProps) {
  const [pageCount, setPageCount] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [width, setWidth] = useState<number | null>(null);
  /** The last drawn page's height, held while the next one renders — see the header. */
  const [heldHeight, setHeldHeight] = useState<number | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const isRTL = locale === 'fa';
  const digits = (value: number) => (isRTL ? faDigits(value) : String(value));

  // Fit to the column: the page's width is the stage's, re-measured whenever it changes.
  // `devicePixelRatio` is left to react-pdf, which draws at the screen's density.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(([entry]) => {
      const next = Math.floor(entry?.contentRect.width ?? 0);
      if (next <= 0) return;
      setWidth(current => {
        // A new width draws a page of a new height; the held one would be wrong.
        if (current !== next) setHeldHeight(null);
        return next;
      });
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  const go = useCallback(
    (delta: number) =>
      setPage(current =>
        pageCount === null ? current : Math.min(pageCount, Math.max(1, current + delta)),
      ),
    [pageCount],
  );

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    // With a modifier the keys are the browser's or the screen reader's, not ours. From the
    // viewer itself or from its buttons and link — none of which use the arrows.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    const forward = event.key === (isRTL ? 'ArrowLeft' : 'ArrowRight');
    go(forward ? 1 : -1);
  };

  const counter =
    pageCount === null
      ? ''
      : labels.page.replace('{page}', digits(page)).replace('{total}', digits(pageCount));

  return (
    <div
      className="pdfv"
      // The keyboard's way in: focus the viewer, then the arrow keys turn the page.
      tabIndex={0}
      role="group"
      aria-roledescription="PDF"
      aria-label={title}
      onKeyDown={onKeyDown}
    >
      <div
        ref={stageRef}
        className="pdfv__stage"
        dir="ltr"
        style={heldHeight ? { minBlockSize: heldHeight } : undefined}
      >
        <Document
          file={src}
          options={OPTIONS}
          suspense={false}
          loading={<PdfFrame label={labels.loading} />}
          error={<PdfFrame label={labels.error} />}
          onLoadSuccess={document => {
            setPageCount(document.numPages);
            setPage(current => Math.min(current, document.numPages));
          }}
          // A link inside the PDF to another of its pages: turn to it.
          onItemClick={({ pageNumber }) => setPage(pageNumber)}
          externalLinkTarget="_blank"
          externalLinkRel="noopener noreferrer"
        >
          {width !== null && (
            <Page
              pageNumber={page}
              width={width}
              loading={heldHeight ? null : <PdfFrame label={labels.loading} />}
              onRenderSuccess={() => setHeldHeight(stageRef.current?.offsetHeight ?? null)}
            />
          )}
        </Document>
      </div>

      <div className="pdfv__bar">
        {pageCount !== null && (
          <>
            <Button
              variant="outline"
              size="sm"
              className="pdfv__btn"
              onClick={() => go(-1)}
              disabled={page <= 1}
            >
              {labels.previous}
            </Button>
            <p className="pdfv__count" aria-live="polite">
              {counter}
            </p>
            <Button
              variant="outline"
              size="sm"
              className="pdfv__btn"
              onClick={() => go(1)}
              disabled={page >= pageCount}
            >
              {labels.next}
            </Button>
          </>
        )}
        {/* Always there — a PDF pdf.js cannot draw is still one click from the reader. */}
        <a className="pdfv__dl" href={src} download={fileName ?? true}>
          {labels.download}
        </a>
      </div>
    </div>
  );
}
