// src/modules/dashboard/components/ContactForm.tsx
/**
 * The contact editor. One row, one form, one submit — see `schemas/contact-form.ts`.
 *
 * Since prompt 23 `/contact` lists the Instagram, the addresses, the phones and the email,
 * so those are the first two sections here — the lists — and the page has no picture, so
 * the cover and gallery fields are gone (their columns are kept; see the schema's header).
 */
'use client';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { FormInput } from '@/common/components/form';
import type { ContactRow } from '@/common/schemas/contact';
import { updateContactAction } from '../actions/contact-actions';
import {
  CONTACT_FORM_FIELDS,
  CONTACT_LOCALE_FIELDS,
  contactFormSchema,
  toContactFormValues,
  type ContactFormValues,
} from '../schemas/contact-form';
import { RecordForm } from './RecordForm';
import { LocaleFieldPair } from './LocaleFieldPair';
import { RepeatableGroupField } from './RepeatableGroupField';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

const SOCIAL_COLUMNS = [
  { key: 'name', label: 'Platform' },
  { key: 'handle', label: 'Handle', dir: 'ltr' },
  { key: 'url', label: 'Link', dir: 'ltr' },
] as const;

const ADDRESS_COLUMNS = [
  { key: 'label', label: 'Label' },
  { key: 'text', label: 'Address' },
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

          <div className="grid gap-4 md:grid-cols-2">
            <RepeatableGroupField<ContactFormValues>
              name="addressesEn"
              label={tr('Addresses · English')}
              columns={ADDRESS_COLUMNS}
              emptyRow={{ label: '', text: '' }}
              itemLabel={tr('Address')}
            />
            <RepeatableGroupField<ContactFormValues>
              name="addressesFa"
              label={tr('Addresses · Persian')}
              columns={ADDRESS_COLUMNS}
              emptyRow={{ label: '', text: '' }}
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

        <section className="flex flex-col gap-5 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
              {tr('Not shown on /contact')}
            </h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Kept on the record, but the contact page no longer shows them. All of them may be left empty.',
              )}
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <FormInput<ContactFormValues> name="postcode" label={tr('Postcode')} />
            <FormInput<ContactFormValues>
              name="press"
              dir="ltr"
              label={tr('Press email')}
              type="email"
            />
            <FormInput<ContactFormValues>
              name="lat"
              dir="ltr"
              label={tr('Latitude')}
              classNames={{ input: 'font-mono' }}
            />
            <FormInput<ContactFormValues>
              name="lng"
              dir="ltr"
              label={tr('Longitude')}
              classNames={{ input: 'font-mono' }}
            />
          </div>

          {CONTACT_LOCALE_FIELDS.map(field => (
            <LocaleFieldPair<ContactFormValues>
              key={field.en}
              label={tr(field.label)}
              en={field.en}
              fa={field.fa}
              multiline={field.multiline}
              rows={'rows' in field ? field.rows : undefined}
            />
          ))}
        </section>
      </RecordForm>
    </div>
  );
}
