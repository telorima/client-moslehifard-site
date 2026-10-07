// src/modules/dashboard/components/ContactForm.tsx
/**
 * The contact editor. One row, one form, one submit — see `schemas/contact-form.ts`.
 *
 * Since prompt 23 `/contact` lists the Instagram, the addresses, the phones and the email,
 * so those are the first two sections here — the lists — and the page has no picture, so
 * the cover and gallery fields are gone (their columns are kept; see the schema's header).
 *
 * Since prompt 24 there is no "Not shown on /contact" section either: the postcode, the press
 * email, the coordinates and the district / city / country / hours / careers pairs are no
 * longer edited here, and a save leaves their columns as they are — see the schema's header.
 */
'use client';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormInput } from '@/common/components/form';
import type { ContactRow } from '@/common/schemas/contact';
import { updateContactAction } from '../actions/contact-actions';
import {
  CONTACT_FORM_FIELDS,
  contactFormSchema,
  toContactFormValues,
  type ContactFormValues,
} from '../schemas/contact-form';
import { RecordForm } from './RecordForm';
import { RepeatableGroupField } from './RepeatableGroupField';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

const SOCIAL_COLUMNS = [
  { key: 'name', label: 'Platform' },
  { key: 'handle', label: 'Handle', dir: 'ltr' },
  { key: 'url', label: 'Link', dir: 'ltr' },
] as const;

/** The map link and embed are Latin URLs on both sides (prompt 36); the embed takes a pasted
 *  `<iframe>` snippet, which is why it is multi-line. Since prompt 37 both span the row, and
 *  the embed is six rows tall, so a pasted snippet shows whole. */
const ADDRESS_COLUMNS = [
  { key: 'label', label: 'Label' },
  { key: 'text', label: 'Address' },
  { key: 'mapUrl', label: 'Google Maps link', dir: 'ltr', wide: true },
  { key: 'embed', label: 'Map embed (optional)', dir: 'ltr', multiline: true, wide: true, rows: 6 },
] as const;

const PHONE_COLUMNS = [
  { key: 'display', label: 'Display' },
  { key: 'href', label: 'Dial number' },
] as const;

export interface ContactFormProps {
  contact: ContactRow;
}

export function ContactForm({ contact }: ContactFormProps) {
  const router = useRouter();
  const { tr } = useDashboardIntl();

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{tr('Contact')}</h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          contact · {tr('one record, saved as a whole')}
        </p>
      </header>

      <RecordForm<ContactFormValues, void>
        resolver={zodResolver(contactFormSchema)}
        defaultValues={toContactFormValues(contact)}
        fields={CONTACT_FORM_FIELDS}
        submitLabel={tr('Save changes')}
        successMessage={tr('Saved. /contact is already showing it, in both languages.')}
        resetToSubmitted
        onSave={values => updateContactAction(values)}
        onSaved={() => router.refresh()}
      >
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
              {tr('Addresses and phones')}
            </h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'What /contact lists beside the form, in this order: Instagram, the addresses, the phones, the email. An address is a label (“Architecture studio”) and the address itself, in each language. A phone is one list for both languages: the number as it is shown, in Latin digits — the Persian page shows it in Persian digits — and the number to dial.',
              )}
            </p>
          </div>

          {/* Stacked, English above Persian (prompt 37): side by side, each list was half the
              form and every field in a row ~235px; stacked, a wide field is the form's width. */}
          <div className="flex flex-col gap-4">
            <RepeatableGroupField<ContactFormValues>
              name="addressesEn"
              label={tr('Addresses · English')}
              description={tr(
                'Map link: open the place in Google Maps, press Share and copy the link. Map embed: press Share → Embed a map and paste the code; without it, the map is found from the address text. Paste the same link and embed in both lists.',
              )}
              columns={ADDRESS_COLUMNS}
              emptyRow={{ label: '', text: '', mapUrl: '', embed: '' }}
              itemLabel={tr('Address')}
            />
            <RepeatableGroupField<ContactFormValues>
              name="addressesFa"
              label={tr('Addresses · Persian')}
              columns={ADDRESS_COLUMNS}
              emptyRow={{ label: '', text: '', mapUrl: '', embed: '' }}
              itemLabel={tr('Address')}
              dir="rtl"
              lang="fa"
            />
          </div>

          <RepeatableGroupField<ContactFormValues>
            name="phones"
            label={tr('Phones')}
            description={tr(
              'Display: 09124274133 or 021-22730054. Dial number: digits only, optionally a leading + — +989124274133.',
            )}
            columns={PHONE_COLUMNS}
            emptyRow={{ display: '', href: '' }}
            itemLabel={tr('Phone')}
            dir="ltr"
          />

          <div className="grid gap-4 md:grid-cols-2">
            <FormInput<ContactFormValues>
              name="email"
              dir="ltr"
              label={tr('Email')}
              type="email"
              required
            />
          </div>
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Socials')}</h2>
          <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
            {tr(
              'A social with a link is a link on /contact, opening in a new tab; without one it is shown as text. The link is the full address, starting with https://.',
            )}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <RepeatableGroupField<ContactFormValues>
              name="socialsEn"
              label={tr('Socials · English')}
              columns={SOCIAL_COLUMNS}
              emptyRow={{ name: '', handle: '', url: '' }}
              itemLabel={tr('Social')}
            />
            <RepeatableGroupField<ContactFormValues>
              name="socialsFa"
              label={tr('Socials · Persian')}
              columns={SOCIAL_COLUMNS}
              emptyRow={{ name: '', handle: '', url: '' }}
              itemLabel={tr('Social')}
              dir="rtl"
              lang="fa"
            />
          </div>
        </section>
      </RecordForm>
    </div>
  );
}
