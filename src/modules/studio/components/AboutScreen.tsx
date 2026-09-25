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
 *    FINAL-02.png`);
 *  - Mansoureh Moslehi Fard's profile, drawn only from facts in the project archive (her
 *    lead-architect and supervision credits and the projects' locations);
 *  - her portrait, `public/about/mansoureh-moslehi.jpg` (from `public/assets/Person.jpg`);
 *  - under it, the TEAM (prompt 23): a `<details>` accordion, closed by default, of the
 *    visible rows of `team_members`, which the ROUTE reads through `getTeamMembers` and
 *    hands in — this screen stays presentational.
 *
 * ~~the contact details, from the same card~~ REMOVED IN PROMPT 23: the owner moved them to
 * `/contact`, which lists the Instagram, both addresses, both phones and the email.
 *
 * `StudioScreen` is kept unchanged for when the `studio` record gets filled in.
 */
import Image from 'next/image';
import { LightboxTrigger } from '@/common/components/lightbox';
import { PLACEHOLDER_IMAGE_PATH, mediaUrl } from '@/common/constants/uploads';
import type { Dictionary } from '@/common/i18n';
import type { TeamMember } from '@/common/schemas/team-member';

const PORTRAIT_PATH = '/about/mansoureh-moslehi.jpg';

/** `.about-profile` gives the portrait at most 22rem, and the whole column below 900px. */
const PORTRAIT_SIZES = '(max-width: 900px) 92vw, 22rem';

/**
 * `.team__grid` (route.css) is pargar's Members grid, measured: four columns from 768px, three
 * from 576px, two below, in a sheet of at most 80rem.
 */
const TEAM_SIZES =
  '(max-width: 575px) 46vw, (max-width: 767px) 30vw, (max-width: 1440px) 22vw, 20rem';

export interface AboutScreenProps {
  dictionary: Dictionary;
  /** The visible members, in order. From `getTeamMembers`; `[]` omits the accordion. */
  team: readonly TeamMember[];
}

export function AboutScreen({ dictionary, team }: AboutScreenProps) {
  const { t } = dictionary;
  const alt = t('about.photoAlt');

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <div className="sheet">
          <div className="split">
            <p className="sheet__lead">{t('about.lead')}</p>
            <aside className="side">
              <h2 className="side__h">{t('about.disciplines')}</h2>
              <p className="side__p">{t('about.disciplineList')}</p>
              <h2 className="side__h">{t('about.based')}</h2>
              <p className="side__p">{t('ui.tehran')}</p>
            </aside>
          </div>

          <h2 className="sheet__h">{t('about.profile')}</h2>
          <div className="about-profile person">
            <span className="person__plate">
              <LightboxTrigger src={PORTRAIT_PATH} alt={alt}>
                <Image
                  src={PORTRAIT_PATH}
                  alt={alt}
                  fill
                  sizes={PORTRAIT_SIZES}
                  className="person__photo"
                  priority
                />
              </LightboxTrigger>
            </span>
            <div>
              <p className="person__name">{t('about.name')}</p>
              <p className="person__role">{t('about.role')}</p>
              <p className="person__bio">{t('about.bio1')}</p>
              <p className="person__bio">{t('about.bio2')}</p>
            </div>
          </div>

          {/*
            THE TEAM (prompt 23), directly under the portrait's block. A native `<details>`,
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
                        <LightboxTrigger src={mediaUrl(member.image.path)} alt={member.image.alt}>
                          <Image
                            src={mediaUrl(member.image.path)}
                            alt={member.image.alt}
                            fill
                            sizes={TEAM_SIZES}
                            className="team__photo"
                          />
                        </LightboxTrigger>
                      ) : (
                        /* Not a viewer trigger, and decorative: a bigger "not uploaded yet" is
                           not a photograph (AGENTS.md 16.2). The caption names the person. */
                        <Image
                          src={PLACEHOLDER_IMAGE_PATH}
                          alt=""
                          fill
                          sizes={TEAM_SIZES}
                          className="team__photo"
                        />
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
