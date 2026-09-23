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
 *  - the contact details, from the same card.
 *
 * `StudioScreen` is kept unchanged for when the `studio` record gets filled in.
 */
import Image from 'next/image';
import { Lat } from '@/common/components/layout';
import { LightboxTrigger } from '@/common/components/lightbox';
import type { Dictionary } from '@/common/i18n';

const PORTRAIT_PATH = '/about/mansoureh-moslehi.jpg';

/** `.about-profile` gives the portrait at most 22rem, and the whole column below 900px. */
const PORTRAIT_SIZES = '(max-width: 900px) 92vw, 22rem';

/** From the studio card. Not shaped: a phone number is dialled, and a handle is typed. */
const CONTACT = {
  phone: '0912 427 4133',
  phoneHref: '+989124274133',
  email: 'm.moslehifard@gmail.com',
  instagram: 'm.moslehifard',
} as const;

export interface AboutScreenProps {
  dictionary: Dictionary;
}

export function AboutScreen({ dictionary }: AboutScreenProps) {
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

          <h2 className="sheet__h">{t('about.contact')}</h2>
          {/* One wrapper per column, as on the contact page: `.cblock + .cblock` adds a
              top margin, which would drop every block after the first. */}
          <div className="cgrid">
            <div>
              <div className="cblock">
                <p className="cblock__k">{t('contact.telephone')}</p>
                <p className="cblock__v">
                  <a className="magnet" href={`tel:${CONTACT.phoneHref}`}>
                    <Lat>{CONTACT.phone}</Lat>
                  </a>
                </p>
              </div>
            </div>
            <div>
              <div className="cblock">
                <p className="cblock__k">{t('contact.email')}</p>
                <p className="cblock__v">
                  <a className="magnet" href={`mailto:${CONTACT.email}`}>
                    <Lat>{CONTACT.email}</Lat>
                  </a>
                </p>
              </div>
            </div>
            <div>
              <div className="cblock">
                <p className="cblock__k">{t('about.instagram')}</p>
                <p className="cblock__v">
                  <a
                    className="magnet"
                    href={`https://instagram.com/${CONTACT.instagram}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Lat>{`@${CONTACT.instagram}`}</Lat>
                  </a>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
