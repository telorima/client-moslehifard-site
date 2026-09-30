// src/modules/design/components/DesignPdf.tsx
/**
 * A design work's PDF section (prompt 27): the heading, then the work's one PDF drawn in
 * place by the site's own viewer.
 *
 * A SERVER COMPONENT. Only the viewer is a client leaf (`common/components/pdf`), and it
 * loads pdf.js itself, client-side only — so this renders on the server, resolves every
 * label from the dictionary, and a work without a PDF ships no PDF code at all. It renders
 * NOTHING when the work has no PDF: no heading over an empty frame, and such a work is byte
 * for byte what it was.
 *
 * The page counter's template is `{page} / {total}` in both languages and is NOT a catalog
 * key: next-intl parses every message as ICU, where `{page}` is an argument `t()` would try
 * to fill, and `catalog.test.ts` forbids `{` and `}` in the catalogs for exactly that reason
 * (prompt 8). It holds no word to translate — digits and a slash — and the viewer shapes the
 * digits for `/fa`.
 */
import { PdfViewer } from '@/common/components/pdf';
import type { Dictionary } from '@/common/i18n';
import { cn } from '@/common/lib/utils';
import type { LocalePdf } from '@/common/schemas/pdf';

const PAGE_COUNTER = '{page} / {total}';

export interface DesignPdfProps {
  pdf: LocalePdf | null;
  /** The work's title — the viewer's accessible name. */
  title: string;
  /** The work's slug — the name the download saves the file under. */
  slug: string;
  dictionary: Dictionary;
  /**
   * `true` in the split layout's media column (prompt 31): from 1024px the heading is visually
   * hidden — still in the accessibility tree, still naming the section — so the page's top
   * lines up with the first plate beside it.
   */
  inSplitColumn?: boolean;
}

export function DesignPdf({ pdf, title, slug, dictionary, inSplitColumn = false }: DesignPdfProps) {
  const { t, locale } = dictionary;
  if (!pdf) return null;

  return (
    <section className="detail__pdf" aria-labelledby="design-pdf">
      <h2 id="design-pdf" className={cn('sheet__h', inSplitColumn && 'lg:sr-only')}>
        {t('design.pdf')}
      </h2>
      <PdfViewer
        src={pdf.src}
        title={title}
        locale={locale}
        fileName={`${slug}.pdf`}
        labels={{
          loading: t('design.pdfLoading'),
          error: t('design.pdfError'),
          previous: t('design.pdfPrevious'),
          next: t('design.pdfNext'),
          page: PAGE_COUNTER,
          download: t('design.pdfDownload'),
          reload: t('design.pdfReload'),
        }}
      />
    </section>
  );
}
