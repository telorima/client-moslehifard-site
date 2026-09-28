// src/modules/design/components/DesignDetail.tsx
/**
 * One design work.
 *
 * Ported field for field from `legacy/js/ui/panel.js:229`, against the record at
 * `legacy/data/works.js:10`: category, year, status, client, scope, materials, team, then
 * the facts table. ~~With the description running beside the specification column.~~
 * Since prompt 19 the description comes first, then the head plates, then the facts.
 *
 * ~~THE ORDER (prompt 27): BackLink, title, blurb, the description (`.prose`), the PDF
 * (`DesignPdf`, only when the work has one — D1), the head plates (`DetailPlates`), the facts,
 * the rest of the photographs (`GalleryBand`).~~ SINCE PROMPT 28 THE OWNER PICKS IT, per work:
 *
 *  - THE HEADER — BackLink, title, blurb — is not a section and always comes first.
 *  - `'vertical'`: the five sections (`DESIGN_SECTION_KEYS`: description, pdf, photos,
 *    facts, gallery) in the work's `sectionOrder`, which defaults to the prompt-27 order.
 *  - `'split'`: under the header, `.detail__split` — two equal columns from 1024px. The
 *    inline-START column holds the head plates, the facts and the description; the inline-END
 *    column holds the PDF, sticky while the other scrolls. The PDF column comes FIRST in the
 *    source, so when the columns stack below 1024px a phone sees the PDF before the photographs
 *    (and a screen reader meets it in the same order); the grid's named areas put it at the
 *    inline end on a wide screen, on the left on /fa and the right on /en with no RTL rule.
 *    The gallery band follows the split, full width.
 *  - A `'split'` work with NO PDF renders exactly like `'vertical'` in the default order —
 *    never a half-empty page.
 *
 * `LightboxAside` comes last and renders nothing here. The viewer's sidebar is a photograph
 * viewer and does not include the PDF.
 *
 * TWO THINGS THAT LOOK LIKE DETAILS AND ARE NOT:
 *
 *  - THE FACTS TABLE RENDERS FROM THE RECORD (`DesignFacts`), not from a label list. `facts` is an array
 *    of `{ k, v }` pairs and BOTH halves are translated — `legacy/data/works.fa.js:28`
 *    carries a Persian `facts` array whose keys are Persian too. So the rows come out of
 *    the locale-resolved record in its own order; a hardcoded list of labels here would
 *    print English keys on the Persian page and silently drop any pair an editor adds.
 *
 *  - THE DESCRIPTION IS SPLIT ON BLANK LINES, exactly as `legacy/js/ui/panel.js:249` did.
 *    Every one of the nine records is two paragraphs separated by `\n\n`; rendered as a
 *    single node those paragraphs run together into one wall of text.
 *
 * `status` is canonical English in the column and is translated by `term()` — it is
 * taxonomy, not content. `legacy/data/works.fa.js` translates it per record and that value
 * is deliberately not stored (AGENTS.md).
 */
import { Fragment, type ReactNode } from 'react';
import {
  BackLink,
  DetailPlates,
  GalleryBand,
  HEAD_PLATE_COUNT,
} from '@/common/components/collection';
import { LightboxAside } from '@/common/components/lightbox';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import { cn } from '@/common/lib/utils';
import type { DesignWork } from '@/common/schemas/design-work';
import { DESIGN_SECTION_KEYS, type DesignSectionKey } from '@/common/schemas/detail-layout';
import { DesignFacts } from './DesignFacts';
import { DesignPdf } from './DesignPdf';

export interface DesignDetailProps {
  work: DesignWork;
  dictionary: Dictionary;
}

export function DesignDetail({ work, dictionary }: DesignDetailProps) {
  const { t, locale } = dictionary;
  const paragraphs = work.description.split(/\n+/).filter(Boolean);
  // Cover first, then the gallery — see `ProjectDetail` for why the split uses the shared
  // constant rather than a literal.
  const images = [...(work.cover ? [work.cover] : []), ...work.gallery];
  // Rendered twice: on the page, and in the viewer's sidebar (`LightboxAside`).
  const description = paragraphs.map(paragraph => <p key={paragraph.slice(0, 32)}>{paragraph}</p>);
  const facts = <DesignFacts work={work} dictionary={dictionary} />;
  // No PDF, no split: the page falls back to the vertical default rather than an empty half.
  const split = work.layout === 'split' && work.pdf !== null;
  // The owner's order is the VERTICAL layout's; a split work that fell back takes the default.
  const order = work.layout === 'vertical' ? work.sectionOrder : DESIGN_SECTION_KEYS;

  const pdf = (
    <DesignPdf pdf={work.pdf} title={work.title} slug={work.slug} dictionary={dictionary} />
  );
  const band = (
    <GalleryBand
      images={images.slice(HEAD_PLATE_COUNT)}
      heading={t('ui.photographs')}
      moreLabel={t('ui.morePhotos')}
    />
  );
  const sections: Record<DesignSectionKey, ReactNode> = {
    description: <div className="prose">{description}</div>,
    pdf,
    photos: <DetailPlates images={images} inSplitColumn={split} />,
    facts,
    gallery: band,
  };

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <article className={cn('detail detail--design', split && 'detail--split')}>
          <BackLink href={localeHref(locale, '/design')} label={t('ui.allWorks')} />

          <h1 className="detail__title">{work.title}</h1>
          <p className="detail__blurb">{work.blurb}</p>

          {split ? (
            <>
              {/* The PDF column first in the source — see the header. */}
              <div className="detail__split detail__split--sticky">
                <div className="detail__col detail__col--media">{sections.pdf}</div>
                <div className="detail__col detail__col--body">
                  {sections.photos}
                  {sections.facts}
                  {sections.description}
                </div>
              </div>
              {sections.gallery}
            </>
          ) : (
            order.map(key => <Fragment key={key}>{sections[key]}</Fragment>)
          )}

          {/* Renders nothing here; see `ProjectDetail`. */}
          <LightboxAside
            title={work.title}
            facts={facts}
            moreLabel={t('ui.more')}
            lessLabel={t('ui.less')}
          >
            {description}
          </LightboxAside>
        </article>
      </div>
    </div>
  );
}
