// src/modules/media/components/MediaDetail.tsx
/**
 * One media entry — a publication, an award, a lecture or an exhibition.
 *
 * Ported from `legacy/js/ui/panel.js:293`. The excerpt is the centrepiece: the eyebrow
 * names the outlet, kind and year, the pull-quote carries the passage with its byline, and
 * the studio's own note on the piece follows it. ~~The note sat beside the specification
 * column.~~ Since prompt 19 the order is quote, note, head plates, facts, related project,
 * band: pargar's "description, photographs, table".
 *
 * THE RELATED PROJECT IS A REAL LINK, and it is resolved before it is rendered. The route
 * looks the slug up and hands in the project or `null`; a record pointing at a project
 * that has been un-published or re-slugged renders the rest of the page with NO link
 * rather than an href that 404s. The join is deliberately not a foreign key
 * (`common/schemas/media.ts`) — a press cutting about a building does not stop existing
 * when the building leaves the site — so tolerating a miss is the read side of that
 * decision, not a defensive habit.
 *
 * `outlet` is bidi-isolated in all three places it appears, and since prompt 15 it uses
 * `<Lat auto>` rather than plain `<Lat>`. It is Latin in some records and Persian in
 * others, so its direction is read from the text rather than forced left-to-right; the
 * isolation is unchanged and is still a no-op in English. See `Lat`'s header for why the
 * attribute alone would not have been enough.
 *
 * `author` is empty for the five award records. `SpecRow` and the quote footer both drop
 * out on an empty value rather than printing a blank byline.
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
import Link from 'next/link';
import {
  BackLink,
  DetailPlates,
  GalleryBand,
  HEAD_PLATE_COUNT,
} from '@/common/components/collection';
import Image from 'next/image';
import { Lat } from '@/common/components/layout';
import { PLACEHOLDER_IMAGE_PATH, mediaUrl } from '@/common/constants/uploads';
import { LightboxAside } from '@/common/components/lightbox';
import type { Dictionary } from '@/common/i18n';
import { localeHref } from '@/common/i18n/navigation';
import type { Media } from '@/common/schemas/media';
import type { Project } from '@/common/schemas/project';
import { MediaFacts } from './MediaFacts';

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

export function MediaDetail({ entry, project, dictionary }: MediaDetailProps) {
  const { t, num, term, locale } = dictionary;

  // Cover first, then the gallery this table gained in prompt 14 — one list, split by the
  // head's own capacity so nothing is shown twice. See `ProjectDetail`.
  const images = [...(entry.cover ? [entry.cover] : []), ...entry.gallery];
  // Rendered twice: on the page, and in the viewer's sidebar (`LightboxAside`). The note
  // is this entry's description.
  const note = <p>{entry.context}</p>;
  const facts = <MediaFacts entry={entry} dictionary={dictionary} />;

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <article className="detail">
          <BackLink href={localeHref(locale, '/media')} label={t('ui.allMedia')} />

          <p className="detail__eyebrow">
            <Lat auto>{entry.outlet}</Lat>
            {` · ${term('kind', entry.type)} · ${num(entry.year)}`}
          </p>
          <h1 className="detail__title">{entry.title}</h1>

          <blockquote className="quote">
            <p className="quote__t">{entry.excerpt}</p>
            {entry.author && (
              <footer className="quote__a">
                {`${entry.author}, `}
                <Lat auto>{entry.outlet}</Lat>
              </footer>
            )}
          </blockquote>

          {/* THE NOTE, then three photographs, then the facts (prompt 19) — see
              `ProjectDetail`. The eyebrow and the quote stay directly under the title. */}
          <div className="detail__note">
            <h2 className="sheet__h sheet__h--flush">{t('media.note')}</h2>
            <div className="prose">{note}</div>
          </div>

          <DetailPlates images={images} />

          {facts}

          {project && (
            <div className="detail__related">
              <h2 className="sheet__h">{t('media.related')}</h2>
              <Link
                className="relate magnet"
                href={localeHref(locale, `/projects/${project.slug}`)}
              >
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
                    {`${term('type', project.types[0] ?? '')} — ${num(project.year)}`}
                  </span>
                </span>
              </Link>
            </div>
          )}

          <GalleryBand
            images={images.slice(HEAD_PLATE_COUNT)}
            heading={t('ui.photographs')}
            moreLabel={t('ui.morePhotos')}
          />

          {/* Renders nothing here; see `ProjectDetail`. */}
          <LightboxAside
            title={entry.title}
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
