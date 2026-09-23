// src/modules/studio/components/StudioScreen.tsx
/**
 * The studio page — one document with an index rail beside it.
 *
 * Ported section for section from `legacy/js/ui/panel.js:350`: the hero band, the
 * manifesto with its margin column, the founders, the numbers, the history, the awards,
 * the twenty-two current people, and the forty who were here before.
 *
 * THE ALUMNI RENDER. That was an open assumption in the brief and it is settled by the
 * source: `legacy/js/ui/panel.js:438` prints `S.alumni` into a `.names` list under the
 * "Previously" heading, and `STUDIO_SECTIONS` gives it a rail entry. Forty names is a
 * short list in three columns, and leaving people who built the archive off the page
 * would be an editorial decision this port has no standing to make.
 *
 * THE RAIL IS ANCHOR LINKS, not buttons. The legacy rail smooth-scrolled with JavaScript
 * and moved `aria-current` as the reader passed each heading. Anchors reach every section
 * with no script at all and survive with JavaScript off; what is NOT reproduced is the
 * scroll-spy, so no entry claims to be current. Asserting the reader is in the first
 * section when they may be anywhere is a worse answer than not asserting one.
 *
 * Persian copy — the manifesto, the biographies, the chapters, every name — comes out of
 * the database verbatim. The NUMBERS are shaped at render by `num()`, because the columns
 * store Latin digits on purpose (AGENTS.md).
 *
 * ─── THE HERO BAND IS A PHOTOGRAPH, OR THE PLACEHOLDER (prompt 15) ───────────────
 * Prompt 14 removed the generated fallback for RECORD images, and the band was one: an
 * `elevation` at a fixed seed, a picture of no particular building. It takes the first
 * image of this page's gallery instead — and where prompt 14 left an EMPTY frame behind
 * that, prompt 15 puts the shipped placeholder. The `.band__cap` caption and the `::after`
 * scrim sit over either state and are untouched by the change.
 *
 * ─── THE FOUNDERS TOOK THE PLACEHOLDER; THE TWENTY-TWO KEEP `portrait()` ─────────
 * The two slots part company in prompt 15 (open decision iv), and the line between them is
 * WHETHER THE SCHEMA HAS SOMEWHERE TO PUT A PHOTOGRAPH:
 *
 *  - A FOUNDER HAS a real `image` field and a real uploader in the dashboard, so an empty
 *    one means "not uploaded yet". The placeholder says that; a generated portrait says the
 *    studio chose a drawing of this person, which is a claim the record does not make.
 *  - `studio.team` IS TWENTY-TWO NAMES — a `string[]` column with nowhere to put a
 *    photograph — so a placeholder there would be PERMANENT rather than pending, and no
 *    editor could ever replace it. `portrait()` stays, and this is the one place that rule
 *    is bounded. Recorded in AGENTS.md.
 *
 * So `common/lib/art/` keeps a caller here, and it is the team's grid. `FOUNDER_RATIO` went
 * with the founders' drawing; `TEAM_RATIO` is still what the twenty-two are drawn at.
 */
import Image from 'next/image';
import { LightboxTrigger } from '@/common/components/lightbox';
import { GalleryBand } from '@/common/components/collection';
import { portrait } from '@/common/lib/art';
import { PLACEHOLDER_IMAGE_PATH, mediaUrl } from '@/common/constants/uploads';
import type { Dictionary } from '@/common/i18n';
import type { MessageKey } from '@/common/i18n';
import type { Studio } from '@/common/schemas/studio';
import { seedOf, type StudioSeeds } from '../lib/seeds';

/**
 * The rail, and the section order — `legacy/js/ui/panel.js:340` exactly. The id is the
 * anchor target, so renaming one breaks a link somebody may have sent.
 */
const SECTIONS: ReadonlyArray<{ id: string; key: MessageKey }> = [
  { id: 'practice', key: 'studio.practice' },
  { id: 'founders', key: 'studio.founders' },
  { id: 'numbers', key: 'studio.numbers' },
  { id: 'history', key: 'studio.history' },
  { id: 'awards', key: 'studio.awards' },
  { id: 'people', key: 'studio.people' },
  { id: 'previously', key: 'studio.previously' },
];

/**
 * The team portrait's ratio — `legacy/js/ui/panel.js:432`.
 *
 * `FOUNDER_RATIO` (0.82, from `:396`) stood beside it until prompt 15 swapped the founders'
 * fallback from a drawing to the placeholder bitmap. Nothing draws a founder any more, so
 * the constant had no reader; the number is recorded here rather than left as dead code.
 */
const TEAM_RATIO = 1.12;

/**
 * `.band` is `aspect-ratio: 21 / 8` at the full content width — `100vw` less `.stage`'s
 * `clamp(1.25rem, 4.5vw, 5rem)` on each side, so about 92vw at every width. One term, no
 * breakpoint: `panel.css:772` changes the RATIO below 860px, never the width.
 */
const BAND_SIZES = '92vw';

/**
 * DERIVED FROM `.duo`, NOT GUESSED, and hoisted because both founder branches need it.
 *
 * `panel.css` gives `.duo` `repeat(auto-fit, minmax(17rem, 1fr))` over the two founders,
 * inside a content region of ~92vw. It holds two columns — so ~46vw each — until that
 * region drops below 2 × 17rem, at which point `auto-fit` collapses to one full-width
 * column. 34rem is that threshold.
 */
const FOUNDER_SIZES = '(max-width: 34rem) 92vw, 46vw';

export interface StudioScreenProps {
  studio: Studio;
  /** English-derived portrait seeds, index-aligned with `studio.founders` / `studio.team`. */
  seeds: StudioSeeds;
  dictionary: Dictionary;
}

export function StudioScreen({ studio, seeds, dictionary }: StudioScreenProps) {
  const { t, num } = dictionary;

  // The page's own gallery: the first image is the hero band, the rest are the band below
  // it. One list, split once, so no photograph is shown twice or dropped between them.
  const [bandImage, ...restOfGallery] = studio.gallery;

  return (
    <div className="route" id="main">
      <div className="route__rail">
        <nav className="jump" aria-label={t('studio.practice')}>
          {SECTIONS.map((section, i) => (
            <a className="jump__b magnet" key={section.id} href={`#s-${section.id}`}>
              <span className="jump__n">{num(String(i + 1).padStart(2, '0'))}</span>
              <span className="jump__t">{t(section.key)}</span>
            </a>
          ))}
        </nav>
      </div>

      <div className="route__main">
        <div className="sheet">
          {/*
            THE BAND HOLDS A PHOTOGRAPH, OR THE PLACEHOLDER (prompts 14 and 15).
            It used to draw `elevation` at the fixed seed `kavan-studio-house` — a picture
            of no particular building, seeded from a CONSTANT rather than from this record,
            so nothing an editor saved could ever change it. Prompt 14 gave this page a real
            gallery, which makes its first image the honest occupant of this slot, and left
            an EMPTY frame behind it. Prompt 15 fills that frame with the shipped
            placeholder: the band is the first thing on the page, and it was a grey box.

            Both branches are the same element with the same `sizes`, so nothing about the
            band's ratio, ground or hairline depends on which one renders. `.band__cap` and
            the `::after` scrim are untouched and sit over either — the caption is what
            keeps the studio's name legible over a photograph.
          */}
          <section className="band" id="s-practice">
            <div className="band__art">
              {bandImage ? (
                <LightboxTrigger src={mediaUrl(bandImage.path)} alt={bandImage.alt}>
                  <Image
                    src={mediaUrl(bandImage.path)}
                    alt={bandImage.alt}
                    fill
                    sizes={BAND_SIZES}
                    className="band__photo"
                  />
                </LightboxTrigger>
              ) : (
                <Image
                  src={PLACEHOLDER_IMAGE_PATH}
                  /* Decorative: it depicts no building. See `PLACEHOLDER_IMAGE_PATH`. */
                  alt=""
                  fill
                  sizes={BAND_SIZES}
                  className="band__photo"
                />
              )}
            </div>
            <div className="band__cap">
              <span className="band__k">{t('ui.tehran')}</span>
              <span className="band__v">{t('brand.name')}</span>
            </div>
          </section>

          <div className="split">
            <p className="sheet__lead">{studio.manifesto}</p>
            <aside className="side">
              <h2 className="side__h">{t('studio.name')}</h2>
              <p className="side__p">{t('brand.meaning')}</p>
              <h2 className="side__h">{t('studio.numbers')}</h2>
              <dl className="side__stats">
                {studio.stats.map(stat => (
                  <div key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{num(stat.value)}</dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>

          <h2 className="sheet__h" id="s-founders">
            {t('studio.founders')}
          </h2>
          <div className="duo">
            {studio.founders.map((founder, i) => (
              <div className="person" key={founder.name}>
                {/*
                  THE PORTRAIT PATH COMES FROM THE ENGLISH RECORD, the alt text from the
                  localized one. Same zip `seedOf` already needed — see `../lib/seeds` — and
                  for the same reason: the English founders array is the authority on which
                  picture a founder has, and only the sentence describing it is per-locale.

                  BOTH HALVES ARE STILL REQUIRED before the photograph renders. A path with
                  no sentence in this language falls to the placeholder rather than reaching
                  the page undescribed — the same answer `toLocaleImage` gives everywhere
                  else, and the reason the test for it is worth keeping.

                  ~~A founder with no photograph keeps the GENERATED portrait.~~ CHANGED IN
                  PROMPT 15: they take the placeholder, because a founder HAS an image field
                  and an uploader, so an empty one means "not uploaded yet" and the drawing
                  claimed otherwise. The twenty-two below have no such field and keep
                  `portrait()`. See this file's header.
                */}
                {seeds.founderImages[i] && founder.imageAlt.trim() ? (
                  <span className="person__plate">
                    <LightboxTrigger
                      src={mediaUrl(seeds.founderImages[i] ?? '')}
                      alt={founder.imageAlt}
                    >
                      <Image
                        src={mediaUrl(seeds.founderImages[i] ?? '')}
                        alt={founder.imageAlt}
                        fill
                        sizes={FOUNDER_SIZES}
                        className="person__photo"
                      />
                    </LightboxTrigger>
                  </span>
                ) : (
                  <span className="person__plate">
                    <Image
                      src={PLACEHOLDER_IMAGE_PATH}
                      /* Decorative: it is a picture of nobody. See `PLACEHOLDER_IMAGE_PATH`. */
                      alt=""
                      fill
                      sizes={FOUNDER_SIZES}
                      className="person__photo"
                    />
                  </span>
                )}
                <p className="person__name">{founder.name}</p>
                <p className="person__role">{founder.role}</p>
                <p className="person__born">{founder.born}</p>
                <p className="person__bio">{founder.bio}</p>
              </div>
            ))}
          </div>

          <h2 className="sheet__h" id="s-numbers">
            {t('studio.numbers')}
          </h2>
          <div className="stats">
            {studio.stats.map(stat => (
              <div className="stat" key={stat.label}>
                <p className="stat__v">{num(stat.value)}</p>
                <p className="stat__k">{stat.label}</p>
              </div>
            ))}
          </div>

          <h2 className="sheet__h" id="s-history">
            {t('studio.history')}
          </h2>
          <div className="timeline">
            {studio.chapters.map(chapter => (
              <div className="tl__row" key={chapter.year}>
                <span className="tl__y">{num(chapter.year)}</span>
                <span className="tl__t">{chapter.text}</span>
              </div>
            ))}
          </div>

          <h2 className="sheet__h" id="s-awards">
            {t('studio.awards')}
          </h2>
          <div className="rows">
            {studio.awards.map(award => (
              <div className="row" key={`${award.year}-${award.title}`}>
                <span className="row__y">{num(award.year)}</span>
                <span>
                  <span className="row__t">{award.title}</span>
                  <br />
                  <span className="row__b">{award.project}</span>
                </span>
                <span className="row__o">{award.body}</span>
                <span className="row__k">{dictionary.term('kind', 'Award')}</span>
              </div>
            ))}
          </div>

          <h2 className="sheet__h" id="s-people">
            {`${t('studio.people')} — ${num(studio.team.length)}`}
          </h2>
          <div className="folk">
            {studio.team.map((person, i) => (
              <figure className="folk__x" key={person}>
                <span
                  className="folk__plate"
                  dangerouslySetInnerHTML={{
                    __html: portrait(seeds.team[i] ?? seedOf(person), TEAM_RATIO),
                  }}
                />
                <figcaption className="folk__n">{person}</figcaption>
              </figure>
            ))}
          </div>

          <h2 className="sheet__h" id="s-previously">
            {`${t('studio.previously')} — ${num(studio.alumni.length)}`}
          </h2>
          <ul className="names">
            {studio.alumni.map(name => (
              <li key={name}>{name}</li>
            ))}
          </ul>

          {/* Everything past the hero band. Renders nothing when the gallery is empty or
              holds one image, which is its state until somebody uploads. */}
          <GalleryBand
            images={restOfGallery}
            heading={t('ui.photographs')}
            moreLabel={t('ui.morePhotos')}
          />
        </div>
      </div>
    </div>
  );
}
