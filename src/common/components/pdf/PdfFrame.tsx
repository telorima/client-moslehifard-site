// src/common/components/pdf/PdfFrame.tsx
/**
 * The frame shown before a PDF's page is drawn, and in place of one that cannot be: A4
 * portrait (1 : 1.414, `.pdfv__frame`) on the column ground, with one line of text — so the
 * first page lands without the page jumping.
 *
 * Its own module, and free of react-pdf, because `PdfViewer`'s `next/dynamic` fallback
 * renders it too: importing it from `PdfDocument` would put pdf.js in the viewer's static
 * graph, the thing the dynamic import exists to prevent.
 */
export function PdfFrame({ label }: { label: string }) {
  return (
    <div className="pdfv__frame">
      <p className="pdfv__msg">{label}</p>
    </div>
  );
}
