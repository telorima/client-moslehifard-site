// src/modules/media/components/MediaDetail.tsx
/**
 * One media entry — a publication, an award, a lecture or an exhibition.
 *
 * Ported from `legacy/js/ui/panel.js:293`. The excerpt is the centrepiece: the eyebrow
 * names the outlet, kind and year, the pull-quote carries the passage with its byline, and
 * the studio's own note on the piece follows it. ~~The note sat beside the specification
 * column.~~ Since prompt 19 the order is quote, note, head plates, facts, related project,
 * band: pargar's "description, photographs, table". Since prompt 26 the entry's VIDEOS sit
 * between the note and the head plates (D1): a recording is primary content for a lecture
 * or an exhibition, so it comes before the photographs. The viewer's sidebar
 * (`LightboxAside`) does not include them — it is a photograph viewer.
 *
 * ─── SINCE PROMPT 28 THE OWNER PICKS THE LAYOUT, per entry ────────────────────────
 *  - THE HEADER — BackLink, eyebrow, title and the quote — is not a section and always comes
 *    first. The quote belongs to it: it plays the role the blurb plays on a design work.
 *  - `'vertical'`: the six sections (`MEDIA_SECTION_KEYS`: note, videos, photos, facts,
 *    related, gallery) in the entry's `sectionOrder`, which defaults to the order above.
 *  - `'split'`: under the header, `.detail__split` — two columns from 1024px: the head
 *    plates, the facts and the note at the inline START; the videos at the inline END, FIRST
 *    in the source so a phone sees them before the photographs when the columns stack. The
 *    related project and the gallery band follow the split, full width, in that order. The
 *    videos column is sticky only when it holds ONE video: a stack of several would be taller
 *    than the screen, and a sticky box taller than its scroller hides its own lower half.
 *  - A `'split'` entry with NO videos renders exactly like `'vertical'` in the default order.
 *
 * ─── ONE CONTENT COLUMN, AND THE COVER SWITCH (prompt 31) ─────────────────────────
 *  - Everything after the header (the quote included in the header) is in ONE `.detail__body`,
 *    10/12 of the article from 1024px, centred — the split or the vertical sections, the
 *    related project and the band all share its edges. The split is `5fr` body and `7fr`
 *    videos, and the videos' heading is visually hidden from 1024px in it. See `DesignDetail`.
 *  - `showCover` off leaves the cover out of `images` (head, band, viewer); with no gallery
 *    either there is no photos section and no placeholder. The card keeps the cover.
 *
 * THE RELATED PROJECT IS A REAL LINK, and it is resolved before it is rendered. The route
 * looks the slug up and hands in the project or `null`; a record pointing at a project
 * that has been un-published or re-slugged renders the rest of the page with NO link
 * rather than an href that 404s. The join is deliberately not a foreign key
 * (`common/schemas/media.ts`) — a press cutting about a building does not stop existing
 * when the building leaves the site — so tolerating a miss is the read side of that
 * decision, not a defensive habit.
 *
 * ─── THE OUTLET AND THE AUTHOR ARE FACT ROWS SINCE PROMPT 24 ──────────────────────
 * They were columns, printed in the eyebrow, in the quote's byline and in the facts table.
 * Migration 0008 moved them into the entry's fact rows ("Outlet", "Author"), which the facts
 * table prints like every other row, and the eyebrow and the quote no longer name them: a
 * fact row is found by its LABEL, which the owner can rename or hide, so no fixed slot on the
 * page can rely on one. The eyebrow reads the kind and the year from `filters`; the quote is
 * the passage alone. Recorded in AGENTS.md, prompt 24.
 *
 * ─── THE DRAWINGS ARE GONE, AND SO IS THE BORROWED SEED (prompt 14) ──────────────
 * Both pictures on this page used to be generated: the plates at the head and the
 * related-project thumbnail, each seeded from the PROJECT's slug so a cutting carried the
 * building. Prompt 14 removed the generated fallback for records, so both show a real
 * photograph when there is one — the entry's own for the head, the project's own for the
 * thumbnail.
 *
 * ~~An entry with no pictures starts at its eyebrow.~~ CHANGED IN PROMPT 15: both slots
 * fall back to the shipped placeholder instead of to nothing. That is one plate at the head
 * (`DetailPlates`' own decision, not this file's) and one thumbnail beside the link.
 */
import { Fragment, type ReactNode } from 'react';
import Link from 'next/link';
import {
  BackLink,
  DETAIL_BODY_FRACTION,
  DetailPlates,
  GalleryBand,
  HEAD_PLATE_COUNT,
  SPLIT_BODY_SHARE,
} from '@/common/components/collection';
import Image from 'next/image';
import { PLACEHOLDER_IMAGE_PATH, mediaUrl } from '@/common/constants/uploads';
import { LightboxAside } from '@/common/components/lightbox';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import { cn } from '@/common/lib/utils';
import type { RecordFilters } from '@/common/schemas/filters';
import type { Media } from '@/common/schemas/media';
import { MEDIA_SECTION_KEYS, type MediaSectionKey } from '@/common/schemas/detail-layout';
import type { Project } from '@/common/schemas/project';
import { MediaFacts } from './MediaFacts';
import { MediaVideos } from './MediaVideos';

/**
 * `.relate__f` is `width: 8.5rem` in `panel.css:705`, dropping to 6rem below 860px. Two
 * fixed widths and no fluid term at all, so the string is those two numbers and nothing is
 * derived — this is the one image on the site whose box never depends on the viewport.
 */
const RELATE_SIZES = '(max-width: 860px) 6rem, 8.5rem';

export interface MediaDetailProps {
  entry: Media;
  /** Resolved by the route. `null` when the entry names no project, or names a missing one. */
  project: Project | null;
  dictionary: Dictionary;
}

/** The first value a record holds on one axis, or `''`. */
const first = (filters: RecordFilters, key: string): string => filters[key]?.[0] ?? '';

export function MediaDetail({ entry, project, dictionary }: MediaDetailProps) {
  const { t, num, term, locale } = dictionary;

  // Cover first, then the gallery this table gained in prompt 14 — one list, split by the
  // head's own capacity so nothing is shown twice. See `ProjectDetail`. Without the cover when
  // the owner switched it off (prompt 31) — see the header.
  const cover = entry.showCover && entry.cover ? [entry.cover] : [];
  const images = [...cover, ...entry.gallery];
  // Rendered twice: on the page, and in the viewer's sidebar (`LightboxAside`). The note
  // is this entry's description.
  const note = <p>{entry.context}</p>;
  const facts = <MediaFacts entry={entry} dictionary={dictionary} />;

  // No videos, no split: the page falls back to the vertical default rather than an empty half.
  const split = entry.layout === 'split' && entry.videos.length > 0;
  // The owner's order is the VERTICAL layout's; a split entry that fell back takes the default.
  const order = entry.layout === 'vertical' ? entry.sectionOrder : MEDIA_SECTION_KEYS;

  const related = project && (
    <div className="detail__related">
      <h2 className="sheet__h">{t('media.related')}</h2>
      <Link className="relate magnet" href={localeHref(locale, `/projects/${project.slug}`)}>
        {/*
                THE PROJECT'S OWN PHOTOGRAPH, OR THE PLACEHOLDER. This was a drawing
                seeded from the project's slug until prompt 14 — the same rule the
                cards followed, applied to a second slot outside `DetailPlates` — and
                an empty frame from then until prompt 15. The frame is kept for the
                same reason `CardPlate` keeps its own: it holds the link's
                proportions, and dropping it would collapse the row.

                A thumbnail beside a link is exactly where an empty box reads worst:
                the row looked like a broken image rather than like a project without
                photographs. Both branches are the same element with the same `sizes`.
              */}
        <span className="relate__f">
          {project.cover ? (
            <Image
              src={mediaUrl(project.cover.path)}
              alt={project.cover.alt}
              fill
              sizes={RELATE_SIZES}
              className="relate__photo"
            />
          ) : (
            <Image
              src={PLACEHOLDER_IMAGE_PATH}
              /*
                      Decorative — and the link is already named by `.relate__t`
                      beside it, so this picture has nothing left to describe.
                    */
              alt=""
              fill
              sizes={RELATE_SIZES}
              className="relate__photo"
            />
          )}
        </span>
        <span className="relate__b">
          <span className="relate__t">{project.title}</span>
          <span className="relate__m">
            {`${term('type', first(project.filters, 'type'))} — ${num(first(project.filters, 'year'))}`}
          </span>
        </span>
      </Link>
    </div>
  );
  const sections: Record<MediaSectionKey, ReactNode> = {
    /* THE NOTE — this entry's description (prompt 19). */
    note: (
      <div className="detail__note">
        <h2 className="sheet__h sheet__h--flush">{t('media.note')}</h2>
        <div className="prose">{note}</div>
      </div>
    ),
    /* The videos (prompt 26) — nothing at all when there are none. */
    videos: (
      <MediaVideos
        videos={entry.videos}
        title={entry.title}
        dictionary={dictionary}
        inSplitColumn={split}
      />
    ),
    photos: (
      <DetailPlates
        images={images}
        columnFraction={split ? DETAIL_BODY_FRACTION * SPLIT_BODY_SHARE : DETAIL_BODY_FRACTION}
        // The cover switched off and no gallery: no photos section at all — see the header.
        placeholder={entry.showCover}
      />
    ),
    facts,
    related,
    gallery: (
      <GalleryBand
        images={images.slice(HEAD_PLATE_COUNT)}
        heading={t('ui.photographs')}
        moreLabel={t('ui.morePhotos')}
      />
    ),
  };

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <article className={cn('detail detail--media', split && 'detail--split')}>
          <BackLink href={localeHref(locale, '/media')} label={t('ui.allMedia')} />

          <p className="detail__eyebrow">
            {[term('kind', first(entry.filters, 'type')), num(first(entry.filters, 'year'))]
              .filter(part => part !== '')
              .join(' · ')}
          </p>
          <h1 className="detail__title">{entry.title}</h1>

          <blockquote className="quote">
            <p className="quote__t">{entry.excerpt}</p>
          </blockquote>

          {/* ONE content column under the header — see the header comment (prompt 31). */}
          <div className="detail__body">
            {split ? (
              <>
                {/* The videos column first in the source — see the header. */}
                <div
                  className={cn(
                    'detail__split',
                    entry.videos.length === 1 && 'detail__split--sticky',
                  )}
                >
                  <div className="detail__col detail__col--media">{sections.videos}</div>
                  <div className="detail__col detail__col--body">
                    {sections.photos}
                    {sections.facts}
                    {sections.note}
                  </div>
                </div>
                {sections.related}
                {sections.gallery}
              </>
            ) : (
              order.map(key => <Fragment key={key}>{sections[key]}</Fragment>)
            )}
          </div>

          {/* Renders nothing here; see `ProjectDetail`. */}
          <LightboxAside
            title={entry.title}
            back={{ href: localeHref(locale, '/media'), label: t('ui.allMedia') }}
            facts={facts}
            moreLabel={t('ui.more')}
            lessLabel={t('ui.less')}
          >
            {note}
          </LightboxAside>
        </article>
      </div>
    </div>
  );
}
