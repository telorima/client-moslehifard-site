// src/modules/studio/components/AboutScreen.tsx
/**
 * The About page — the Studio section brought back under a new name.
 *
 * NOT `StudioScreen`. That screen renders the `studio` record (manifesto, founders, numbers,
 * history, awards, team, alumni), and that record is empty: reusing it would put seven
 * headings over nothing on the page. This one is a single profile, written in the
 * dictionary under `about.*`, so it is bilingual without a database row:
 *
 *  - the practice and its four disciplines, from the studio card (`public/assets/mansoure
 *    FINAL-02.webp`);
 *  - Mansoureh Moslehi Fard's profile, drawn only from facts in the project archive (her
 *    lead-architect and supervision credits and the projects' locations);
 *  - her portrait, `public/about/mansoureh-moslehi.webp` (from `public/assets/Person.webp`;
 *    both JPEGs until prompt 44);
 *  - under it, the TEAM (prompt 23): a `<details>` accordion, closed by default, of the
 *    visible rows of `team_members`, which the ROUTE reads through `getTeamMembers` and
 *    hands in — this screen stays presentational.
 *
 * ─── PROMPT 35: THE WORDS AND THE PORTRAIT ARE A RECORD, WITH THE CATALOG BEHIND IT ──
 * Everything above the team is the `about` record now (`getAbout`, handed in by the
 * route), resolved FIELD BY FIELD: a stored value that holds anything after a trim wins,
 * otherwise the catalog key it replaced fills in — `about.lead`, `about.disciplineList`,
 * `ui.tehran`, `about.profile`, `about.name`, `about.role`, `[about.bio1, about.bio2]`, and
 * `PORTRAIT_PATH` with `about.photoAlt`. With no record at all (`null`) every field falls
 * back, and the HTML is the HTML this screen rendered before the table existed. The
 * headings (`about.disciplines`, `about.based`, `about.team`, `about.cofounders`) are
 * interface words and stay in the catalog.
 *
 * And the CO-FOUNDERS (prompt 35): a second `<details>`, the team accordion's markup and
 * caret, directly above it — pargar's "Co-Founders" block (pargar.studio/aboutus): one row
 * per person, the photograph at 3/12 with the name and role under it, the biography at 9/12
 * beside it. ~~Left out when the record has none.~~
 *
 * ─── PROMPT 38: THE FOUNDER IS THE FIRST CO-FOUNDER ───────────────────────────────
 * ~~The founder block under the hero: the `profileHeading` heading, the large portrait beside
 * the name, role and biography (`.about-profile`).~~ Gone. Mansoureh Moslehi Fard is now the
 * FIRST row of the Co-founders block, built from the same field-by-field fallback the block
 * used (name, role, biography, portrait), followed by the stored co-founders in order. It is
 * done in the RENDERING, not in the data: the dashboard's founder fields still edit her, and
 * `profileHeading` is no longer shown (its column and field stay). Since she always exists,
 * the block always renders; the empty branch remains only for a list that is somehow empty.
 * Her photograph is a viewer trigger, as the portrait was. The block stays CLOSED by default,
 * as pargar's is. The page's heading outline is now the hero's two `h2`s (Disciplines, Based
 * in); the accordions' summaries are not headings.
 *
 * ~~the contact details, from the same card~~ REMOVED IN PROMPT 23: the owner moved them to
 * `/contact`, which lists the Instagram, both addresses, both phones and the email.
 *
 * `StudioScreen` is kept unchanged for when the `studio` record gets filled in.
 */
import Image from 'next/image';
import { LightboxTrigger } from '@/common/components/lightbox';
import {
  PLACEHOLDER_IMAGE_PATH,
  PLACEHOLDER_IMAGE_SIZE,
  UNKNOWN_IMAGE_SIZE,
  mediaUrl,
} from '@/common/constants/uploads';
import type { Dictionary } from '@/common/i18n';
import type { About, LocaleCofounder } from '@/common/schemas/about';
import type { LocaleImage } from '@/common/schemas/image';
import type { TeamMember } from '@/common/schemas/team-member';

const PORTRAIT_PATH = '/about/mansoureh-moslehi.webp';
/** The shipped portrait's pixel size — a file in the repository. Change the file, change this. */
const PORTRAIT_SIZE = { width: 1537, height: 1023 } as const;

/**
 * `.team__grid` (route.css) is pargar's Members grid, measured: four columns from 768px, ~~three
 * from 576px, two below~~ ONE below 768px since prompt 40 (every phone photograph is the
 * column's width, at its own shape), in a sheet of at most 80rem. The one-column band is the
 * whole sheet, as `COFOUNDER_SIZES` says below.
 */
const TEAM_SIZES = '(max-width: 767px) 92vw, (max-width: 1440px) 22vw, 20rem';

/**
 * `.cofounder` (route.css) is the whole sheet below 768px and 3 of 12 columns from it, in a
 * sheet of at most 80rem: ⌈92 / 1⌉ on a phone, ⌈92 × 3/12⌉ = 23vw above, capped at 20rem.
 * Prompt 38 made the frame a 2:3 portrait; its width, and so this hint, did not change.
 */
const COFOUNDER_SIZES = '(max-width: 767px) 92vw, (max-width: 1440px) 23vw, 20rem';

/** A stored value when it holds anything after a trim; otherwise the catalog's. */
const storedOr = (stored: string | undefined, fallback: string) =>
  stored?.trim() ? stored : fallback;

export interface AboutScreenProps {
  dictionary: Dictionary;
  /**
   * The `about` record in this language (`getAbout`), or `null` when nothing has been saved.
   * Every empty field falls back to the catalog — see the header.
   */
  about: About | null;
  /** The visible members, in order. From `getTeamMembers`; `[]` omits the accordion. */
  team: readonly TeamMember[];
}

/** One row of the Co-founders block, its photograph already resolved to a URL. */
interface CofounderView {
  name: string;
  role: string;
  bio: string[];
  photo: Photo | null;
}

/**
 * A photograph with the size `next/image` is given (prompt 40). ~~`fill`~~ Never `fill` here
 * any more: `fill` writes `position: absolute; height: 100%` inline, and below 768px the plate
 * takes the photograph's own shape, which only an image in flow can give it. From 768px
 * `route.css` positions the image over the fixed square (2:3 for a co-founder) and crops it
 * with `cover`, which is what `fill` did. An unmeasured stored photograph renders at the
 * nominal `UNKNOWN_IMAGE_SIZE` and takes its real shape as it loads.
 */
interface Photo {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const toPhoto = (image: LocaleImage): Photo => ({
  src: mediaUrl(image.path),
  alt: image.alt,
  width: image.width ?? UNKNOWN_IMAGE_SIZE.width,
  height: image.height ?? UNKNOWN_IMAGE_SIZE.height,
});

const toView = (cofounder: LocaleCofounder): CofounderView => ({
  name: cofounder.name,
  role: cofounder.role,
  bio: cofounder.bio,
  photo: cofounder.image ? toPhoto(cofounder.image) : null,
});

export function AboutScreen({ dictionary, about, team }: AboutScreenProps) {
  const { t } = dictionary;
  // THE FOUNDER (prompt 38), from the same field-by-field fallback the founder block used.
  const founder: CofounderView = {
    name: storedOr(about?.name, t('about.name')),
    role: storedOr(about?.role, t('about.role')),
    bio: about?.bio.length ? about.bio : [t('about.bio1'), t('about.bio2')],
    photo: about?.portrait
      ? toPhoto(about.portrait)
      : { src: PORTRAIT_PATH, alt: t('about.photoAlt'), ...PORTRAIT_SIZE },
  };
  const cofounders = [founder, ...(about?.cofounders ?? []).map(toView)];

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <div className="sheet">
          <div className="split">
            <p className="sheet__lead">{storedOr(about?.lead, t('about.lead'))}</p>
            <aside className="side">
              <h2 className="side__h">{t('about.disciplines')}</h2>
              <p className="side__p">{storedOr(about?.disciplines, t('about.disciplineList'))}</p>
              <h2 className="side__h">{t('about.based')}</h2>
              <p className="side__p">{storedOr(about?.based, t('ui.tehran'))}</p>
            </aside>
          </div>

          {/*
            THE CO-FOUNDERS (prompt 35), directly above the team and in the same markup: a
            native `<details>`, CLOSED by default as pargar's is, with the team's caret. One
            row per person — the photograph and the name under it, the biography beside it.
            Since prompt 38 the founder is its first row, so it always renders.
          */}
          {cofounders.length > 0 && (
            <details className="team team--cofounders">
              <summary className="team__head">
                <span>{t('about.cofounders')}</span>
                <svg className="team__caret" viewBox="0 0 8 8" aria-hidden="true">
                  <line x1="0" y1="4" x2="8" y2="4" />
                  <line x1="4" y1="0" x2="4" y2="8" />
                </svg>
              </summary>
              <div className="cofounders">
                {cofounders.map((cofounder, index) => (
                  <CofounderRow key={index} cofounder={cofounder} />
                ))}
              </div>
            </details>
          )}

          {/*
            THE TEAM (prompt 23), directly under the Co-founders block. A native `<details>`,
            CLOSED by default, following `FacetRail`'s markup and caret: it opens and closes
            with no JavaScript, and `<summary>` is its keyboard control (Enter or Space). With
            no visible member the whole accordion is left out — a heading that opens onto
            nothing reads as broken.
          */}
          {team.length > 0 && (
            <details className="team">
              <summary className="team__head">
                <span>{t('about.team')}</span>
                <svg className="team__caret" viewBox="0 0 8 8" aria-hidden="true">
                  <line x1="0" y1="4" x2="8" y2="4" />
                  <line x1="4" y1="0" x2="4" y2="8" />
                </svg>
              </summary>
              <div className="team__grid">
                {team.map(member => (
                  <figure key={member.id} className="team__member">
                    <span className="team__plate">
                      {member.image ? (
                        <PhotoTrigger photo={toPhoto(member.image)} sizes={TEAM_SIZES} />
                      ) : (
                        /* Not a viewer trigger, and decorative: a bigger "not uploaded yet" is
                           not a photograph (AGENTS.md 16.2). The caption names the person. */
                        <Placeholder sizes={TEAM_SIZES} />
                      )}
                    </span>
                    <figcaption>
                      <span className="team__name">{member.name}</span>
                      {member.role && <span className="team__role">{member.role}</span>}
                    </figcaption>
                  </figure>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * One co-founder: the photograph with the name and role under it, the biography beside. The
 * frame is the team's `.team__plate` with the portrait modifier (prompt 38): 2:3, as pargar's.
 */
function CofounderRow({ cofounder }: { cofounder: CofounderView }) {
  const { photo } = cofounder;
  return (
    <div className="cofounder">
      <figure className="team__member cofounder__figure">
        <span className="team__plate team__plate--portrait">
          {photo ? (
            <PhotoTrigger photo={photo} sizes={COFOUNDER_SIZES} />
          ) : (
            /* Decorative and not a trigger, as a team member's placeholder (AGENTS.md 16.2). */
            <Placeholder sizes={COFOUNDER_SIZES} />
          )}
        </span>
        <figcaption>
          <span className="team__name">{cofounder.name}</span>
          {cofounder.role && <span className="team__role">{cofounder.role}</span>}
        </figcaption>
      </figure>
      {cofounder.bio.length > 0 && (
        <div className="cofounder__bio">
          {cofounder.bio.map((paragraph, index) => (
            <p key={index} className="person__bio">
              {paragraph}
            </p>
          ))}
        </div>
      )}
    </div>
  );
}

/** A photograph that opens in the viewer, at its own size — see `Photo`. */
function PhotoTrigger({ photo, sizes }: { photo: Photo; sizes: string }) {
  return (
    <LightboxTrigger src={photo.src} alt={photo.alt}>
      <Image
        src={photo.src}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        sizes={sizes}
        className="team__photo"
      />
    </LightboxTrigger>
  );
}

/** The shipped placeholder, decorative, at its own 8:5 — cropped by the frame from 768px. */
function Placeholder({ sizes }: { sizes: string }) {
  return (
    <Image
      src={PLACEHOLDER_IMAGE_PATH}
      alt=""
      width={PLACEHOLDER_IMAGE_SIZE.width}
      height={PLACEHOLDER_IMAGE_SIZE.height}
      sizes={sizes}
      className="team__photo"
    />
  );
}
