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
 *  - `'split'`: under the header, `.detail__split` — two columns from 1024px. The
 *    inline-START column holds the head plates, the facts and the description; the inline-END
 *    column holds the PDF, sticky while the other scrolls. The PDF column comes FIRST in the
 *    source, so when the columns stack below 1024px a phone sees the PDF before the photographs
 *    (and a screen reader meets it in the same order); the grid's named areas put it at the
 *    inline end on a wide screen, on the left on /fa and the right on /en with no RTL rule.
 *    The gallery band follows the split, full width.
 *  - A `'split'` work with NO PDF renders exactly like `'vertical'` in the default order —
 *    never a half-empty page.
 *
 * ─── ONE CONTENT COLUMN, AND THE COVER SWITCH (prompt 31) ─────────────────────────
 *  - Everything after the header is in ONE `.detail__body` — the split or the vertical
 *    sections, the gallery band — which is 10/12 of the article from 1024px, centred, and full
 *    width below (`route.css`). Every section shares its two edges; the header stays flush with
 *    the masthead. The split is ~~two equal columns~~ `5fr` body and `7fr` PDF since prompt 31,
 *    and the PDF column's heading is visually hidden from 1024px so both columns start on one
 *    line.
 *  - `showCover` (migration 0012, on by default): off, the cover is not put in front of the
 *    gallery, so the head plates, the band's split (`HEAD_PLATE_COUNT`) and the viewer all
 *    follow from the gallery alone. With no gallery either there is NO photos section — not the
 *    placeholder (`placeholder={false}`): the owner asked for the photograph to go away. The
 *    card on `/design` keeps the cover either way.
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
  DETAIL_BODY_FRACTION,
  DetailPlates,
  GalleryBand,
  HEAD_PLATE_COUNT,
  SPLIT_BODY_SHARE,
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
  // constant rather than a literal. Without the cover when the owner switched it off (prompt
  // 31): the head, the band and the viewer all read this one list.
  const cover = work.showCover && work.cover ? [work.cover] : [];
  const images = [...cover, ...work.gallery];
  // Rendered twice: on the page, and in the viewer's sidebar (`LightboxAside`).
  const description = paragraphs.map(paragraph => <p key={paragraph.slice(0, 32)}>{paragraph}</p>);
  const facts = <DesignFacts work={work} dictionary={dictionary} />;
  // No PDF, no split: the page falls back to the vertical default rather than an empty half.
  const split = work.layout === 'split' && work.pdf !== null;
  // The owner's order is the VERTICAL layout's; a split work that fell back takes the default.
  const order = work.layout === 'vertical' ? work.sectionOrder : DESIGN_SECTION_KEYS;

  const pdf = (
    <DesignPdf
      pdf={work.pdf}
      title={work.title}
      slug={work.slug}
      dictionary={dictionary}
      inSplitColumn={split}
    />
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
    photos: (
      <DetailPlates
        images={images}
        columnFraction={split ? DETAIL_BODY_FRACTION * SPLIT_BODY_SHARE : DETAIL_BODY_FRACTION}
        // The cover switched off and no gallery: no photos section at all — see the header.
        placeholder={work.showCover}
      />
    ),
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

          {/* ONE content column under the header — see the header comment (prompt 31). */}
          <div className="detail__body">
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
          </div>

          {/* Renders nothing here; see `ProjectDetail`. */}
          <LightboxAside
            title={work.title}
            back={{ href: localeHref(locale, '/design'), label: t('ui.allWorks') }}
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
