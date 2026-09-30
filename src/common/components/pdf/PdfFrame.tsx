// src/common/components/pdf/PdfFrame.tsx
/**
 * The frame shown before a PDF's page is drawn, and in place of one that cannot be: A4
 * portrait (1 : 1.414, `.pdfv__frame`), ~~on the column ground~~ outlined by a 1px rule since
 * prompt 31 (the viewer has no ground of its own any more), with one line of text — so the
 * first page lands without the page jumping.
 *
 * `action` (prompt 31) is an optional control under the text: the error frame carries the
 * viewer's reload button there, so a PDF that failed to load has a visible way back.
 *
 * Its own module, and free of react-pdf, because `PdfViewer`'s `next/dynamic` fallback
 * renders it too: importing it from `PdfDocument` would put pdf.js in the viewer's static
 * graph, the thing the dynamic import exists to prevent.
 */
import type { ReactNode } from 'react';

export function PdfFrame({ label, action }: { label: string; action?: ReactNode }) {
  return (
    <div className="pdfv__frame">
      <div className="pdfv__frame-body">
        <p className="pdfv__msg">{label}</p>
        {action}
      </div>
    </div>
  );
}
