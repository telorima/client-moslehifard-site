// src/modules/contact/components/ContactScreen.tsx
/**
 * The contact page: how to reach the studio, and the one form on the public site.
 *
 * A Server Component; the only client JavaScript below it is the form's own leaf.
 *
 * ─── PROMPT 23: NO PICTURE, TWO COLUMNS ──────────────────────────────────────────
 * The owner asked for the image to go and for the details to sit beside the form: at the
 * inline START (left on `/en`, right on `/fa` — the grid follows the document's direction) a
 * list with an icon per line, and at the inline END the form. Below 900px they stack, the
 * list first. So the hero band, the "Find us" block with its photograph and the gallery band
 * are gone, and so is the three-column detail grid with the hours, the press inbox and the
 * careers line. Their columns stay in the database (decision iii in AGENTS.md); the cover
 * and gallery can come back by restoring this markup and the dashboard fields.
 *
 * ~~The list, in this order, a group with no data left out:~~
 *
 * ~~  Instagram   a link to the social's `url` (new in prompt 23), new tab, text `@handle`~~
 * ~~  Addresses   one line each, "<label>: <text>" — the owner's two studios~~
 * ~~  Phones      one `tel:` link each~~
 * ~~  Email       a `mailto:` link~~
 *
 * ─── PROMPT 38: THREE LABELLED GROUPS ─────────────────────────────────────────────
 * The owner asked for the details in three groups, each with a small heading, in this order,
 * a group with no lines left out heading and all:
 *
 *   Address           `contact.address` — one line each, "<label>: <text>", the map link
 *   Phone             `contact.telephone` — one `tel:` link each, THEN the `mailto:` link
 *   Social networks   `contact.socials` — Instagram, LinkedIn and any other social
 *
 * The EMAIL is the last line of the Phone group: the owner's list did not name it, and it is
 * a direct contact like a number. A fourth "Email" group is the alternative, not taken without
 * the owner. Each group is a `<div>` (not a `<section>`: three more landmarks would only be
 * noise) with an `h2` (the form column's heading is an `h2`
 * too) in the about page's small group-label look (`.side__h`), and its list is
 * `aria-labelledby` that heading. The lines themselves are unchanged.
 *
 * ─── ~~THE SOCIALS ARE TEXT, NOT LINKS~~ REVERSED IN PROMPT 23 ─────────────────────
 * Prompt 5 refused to invent `https://instagram.com/<handle>` because the record carried no
 * URL, and said the socials would become anchors "when the dashboard grows a URL column". It
 * has: a social with a `url` is a link, and one without is still text.
 *
 * ─── ~~PHONES ARE NOT SHAPED~~ REVERSED IN PROMPT 23 ──────────────────────────────
 * This file used to keep a phone number Latin on `/fa` ("Persian numerals in a `tel:` label
 * are read by nobody's dialler"). The owner wrote her numbers in Persian digits, so on `/fa`
 * the LABEL goes through `num()` — "۰۹۱۲۴۲۷۴۱۳۳", "۰۲۱-۲۲۷۳۰۰۵۴" — while the `href` stays
 * Latin, which is what a dialler reads. Each number is a `<bdi dir="ltr">`, so the hyphen in
 * the landline does not reorder its halves on the right-to-left page.
 *
 * ─── LATIN RUNS ARE ISOLATED ──────────────────────────────────────────────────────
 * The handle and the email go through `<Lat>` (`i18n.css`'s `.lat`), as they always have.
 *
 * ─── THE ICONS ARE DECORATIVE ─────────────────────────────────────────────────────
 * Each is `aria-hidden`, so what the icon says to the eye is said to a screen reader by a
 * visually hidden word (`.u-sr`): the platform's name, "Telephone", "Email". An address
 * carries its own label.
 *
 * ─── PROMPT 36: A MAP PER ADDRESS ─────────────────────────────────────────────────
 * An address with a `mapUrl` has its TEXT as a link to that place on Google Maps, new tab,
 * with a visually hidden "(opens Google Maps)" so the new tab is announced. Under the split a
 * "Map" section shows one embedded map per address that has an `embed` — or a `mapUrl` but no
 * embed, in which case the map is Google's search for the address text (`mapEmbedSrc`) —
 * captioned with the address's label. No address with either: no section at all.
 *
 * The iframe is lazy (`loading="lazy"`), so Google is not contacted until the map nears the
 * viewport; once it loads, Google sets its own cookies. That is recorded in AGENTS.md, with
 * click-to-load as the alternative if the owner ever wants no request before a click.
 *
 * ─── PROMPT 37: THE MAPS LIVE IN THE DETAILS COLUMN ───────────────────────────────
 * ~~Under the split a "Map" section…~~ The section is no longer under the split, where one
 * map took the sheet's whole width (1166 × 555 at 1440). The list and the maps share one
 * column element, `.contact-split__info`, the split's FIRST child, so the grid still has
 * exactly two children — the details column and the form column, in that order — and the
 * maps sit directly under the list on both locales (the left on `/en`, the right on `/fa`).
 * They are small squares, three a row (two below 480px), whatever their count, so the
 * `--two` modifier is gone. No map of its own is a link: the address text above already
 * opens Google Maps in a new tab.
 */
import type { ReactNode } from 'react';
import { Lat } from '@/common/components/layout';
import type { Dictionary } from '@/common/i18n';
import {
  InstagramIcon,
  LinkedInIcon,
  MailIcon,
  MapPinIcon,
  PhoneIcon,
} from '@/common/icons/outline';
import { mapEmbedSrc, type Contact, type Social } from '@/common/schemas/contact';
import { ContactForm } from './ContactForm';

export interface ContactScreenProps {
  contact: Contact;
  dictionary: Dictionary;
}

/** `@m.moslehifard`, whether or not the stored handle carries its `@`. */
const atHandle = (handle: string) => (handle.startsWith('@') ? handle : `@${handle}`);

/** By its link or its name, in either language. */
const isInstagram = (social: Social) =>
  /instagram\.com/i.test(social.url) || /instagram|اینستاگرام/i.test(social.name);

/** The same test for LinkedIn (prompt 38). */
const isLinkedIn = (social: Social) =>
  /linkedin\.com/i.test(social.url) || /linkedin|لینکدین/i.test(social.name);

/** The platform's icon, or none: a platform with no icon keeps its name visible. */
const socialIcon = (social: Social): ReactNode =>
  isInstagram(social) ? <InstagramIcon /> : isLinkedIn(social) ? <LinkedInIcon /> : null;

/** One labelled group: a small heading, then its lines, the list named by the heading. */
function Group({ id, heading, children }: { id: string; heading: string; children: ReactNode }) {
  return (
    <div className="cgroup">
      <h2 className="side__h" id={id}>
        {heading}
      </h2>
      <ul className="clist" aria-labelledby={id}>
        {children}
      </ul>
    </div>
  );
}

/** One line of the list: the icon (hidden from assistive technology) and the content. */
function Line({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <li className="clist__line">
      <span className="clist__icon">{icon}</span>
      <span className="clist__v">{children}</span>
    </li>
  );
}

/**
 * `locale` was a third prop until prompt 8. Its only job was reaching `ContactForm`, which
 * needed it to build a dictionary in the browser; the form reads both from
 * `NextIntlClientProvider` now, so the screen has nothing left to forward.
 */
export function ContactScreen({ contact, dictionary }: ContactScreenProps) {
  const { t, num } = dictionary;

  const socials = contact.socials.filter(social => social.handle.trim() !== '');
  const maps = contact.addresses.filter(address => address.embed || address.mapUrl);

  /** The handle, as a link when there is a URL. Another platform keeps its name visible. */
  const socialContent = (social: Social) => {
    const text = (
      <>
        <span className={socialIcon(social) ? 'u-sr' : 'clist__k'}>{`${social.name} `}</span>
        <Lat>{atHandle(social.handle)}</Lat>
      </>
    );
    return social.url ? (
      <a className="magnet" href={social.url} target="_blank" rel="noopener noreferrer">
        {text}
      </a>
    ) : (
      text
    );
  };

  return (
    <div className="route route--solo" id="main">
      <div className="route__main">
        <div className="sheet">
          <section className="contact-split">
            <div className="contact-split__info">
              {contact.addresses.length > 0 && (
                <Group id="contact-address" heading={t('contact.address')}>
                  {contact.addresses.map((address, index) => (
                    <Line key={`address-${index}`} icon={<MapPinIcon />}>
                      {address.label && <span className="clist__k">{`${address.label}: `}</span>}
                      {address.mapUrl ? (
                        <a
                          className="magnet"
                          href={address.mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {address.text}
                          <span className="u-sr">{` ${t('contact.openMap')}`}</span>
                        </a>
                      ) : (
                        address.text
                      )}
                    </Line>
                  ))}
                </Group>
              )}

              {(contact.phones.length > 0 || contact.email) && (
                <Group id="contact-phone" heading={t('contact.telephone')}>
                  {contact.phones.map(phone => (
                    <Line key={phone.href} icon={<PhoneIcon />}>
                      <a className="magnet" href={`tel:${phone.href}`}>
                        <span className="u-sr">{`${t('contact.telephone')} `}</span>
                        <bdi dir="ltr">{num(phone.display)}</bdi>
                      </a>
                    </Line>
                  ))}

                  {contact.email && (
                    <Line icon={<MailIcon />}>
                      <a className="magnet" href={`mailto:${contact.email}`}>
                        <span className="u-sr">{`${t('contact.email')} `}</span>
                        <Lat>{contact.email}</Lat>
                      </a>
                    </Line>
                  )}
                </Group>
              )}

              {socials.length > 0 && (
                <Group id="contact-socials" heading={t('contact.socials')}>
                  {socials.map(social => (
                    <Line key={`${social.name}-${social.handle}`} icon={socialIcon(social)}>
                      {socialContent(social)}
                    </Line>
                  ))}
                </Group>
              )}

              {maps.length > 0 && (
                <section className="cmaps" aria-labelledby="contact-maps">
                  <h2 className="sheet__h" id="contact-maps">
                    {t('contact.map')}
                  </h2>
                  <div className="cmaps__grid">
                    {maps.map((address, index) => (
                      <figure className="cmaps__fig" key={`map-${index}`}>
                        <iframe
                          className="cmaps__frame"
                          src={mapEmbedSrc(address)}
                          title={
                            address.label ? `${address.label} — ${address.text}` : address.text
                          }
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                          allowFullScreen
                        />
                        <figcaption className="cmaps__cap">
                          {address.label || address.text}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              )}
            </div>

            <div>
              <h2 className="sheet__h">{t('form.write')}</h2>
              <p className="cblock__v cblock__v--sm">{t('form.intro')}</p>
              <div className="pt-6">
                <ContactForm />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
