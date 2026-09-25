// src/modules/design/components/DesignDetail.tsx
/**
 * One design work.
 *
 * Ported field for field from `legacy/js/ui/panel.js:229`, against the record at
 * `legacy/data/works.js:10`: category, year, status, client, scope, materials, team, then
 * the facts table. ~~With the description running beside the specification column.~~
 * Since prompt 19 the description comes first, then the head plates, then the facts.
 *
 * THE ORDER (prompt 27): BackLink, title, blurb, the description (`.prose`), the PDF
 * (`DesignPdf`, only when the work has one — D1), the head plates (`DetailPlates`), the facts,
 * the rest of the photographs (`GalleryBand`), then `LightboxAside`, which renders nothing
 * here. The viewer's sidebar is a photograph viewer and does not include the PDF.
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
import {
  BackLink,
  DetailPlates,
  GalleryBand,
  HEAD_PLATE_COUNT,
} from '@/common/components/collection';
import { LightboxAside } from '@/common/components/lightbox';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { DesignWork } from '@/common/schemas/design-work';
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

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <article className="detail">
          <BackLink href={localeHref(locale, '/design')} label={t('ui.allWorks')} />

          <h1 className="detail__title">{work.title}</h1>
          <p className="detail__blurb">{work.blurb}</p>

          {/* Description, three photographs, then the facts — see `ProjectDetail`. */}
          <div className="prose">{description}</div>

          {/* The PDF after the description, before the photographs (prompt 27, D1). */}
          <DesignPdf pdf={work.pdf} title={work.title} slug={work.slug} dictionary={dictionary} />

          <DetailPlates images={images} />

          {facts}

          <GalleryBand
            images={images.slice(HEAD_PLATE_COUNT)}
            heading={t('ui.photographs')}
            moreLabel={t('ui.morePhotos')}
          />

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
