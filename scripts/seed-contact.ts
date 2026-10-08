// scripts/seed-contact.ts — `npm run db:seed-contact`
//
// Fills the contact singleton with what `/contact` lists (prompt 23): the owner's Instagram,
// her two studios, her two numbers and her email.
//
//   Instagram  @m.moslehifard — https://instagram.com/m.moslehifard
//   آتلیه معماری: تهران، تجریش        Architecture studio: Tajrish, Tehran
//   آتلیه هنری: تهران، قیطریه          Art studio: Gheytarieh, Tehran
//   09124274133 · 021-22730054
//   m.moslehifard@gmail.com
//
// THE PERSIAN IS THE OWNER'S, VERBATIM (she wrote the numbers in Persian digits; they are
// stored in Latin digits and `num()` shapes them on `/fa`). THE ENGLISH ADDRESSES ARE A
// TRANSLATION made for prompt 23 and are OWED TO THE OWNER for confirmation — see AGENTS.md.
//
// Only these fields are written. The hours, careers copy, press inbox, coordinates and the
// old single address and phone columns stay whatever they are; the page no longer shows them.
//
// Idempotent: it sets the same values every run. It touches the database only, not the
// running site's cache, so a deployed site shows the change after its next restart (or
// after any save of /dashboard/contact, which purges the `contact` tag).
//
// Run under `tsx --conditions=react-server` for the same reason as `seed-taxonomy.ts`.
import * as contactRepo from '../src/common/services/contact-repository';
import { contactUpdateSchema, type ContactUpdate } from '../src/common/schemas/contact';

const INSTAGRAM_URL = 'https://instagram.com/m.moslehifard';

const FROM_OWNER: ContactUpdate = {
  email: 'm.moslehifard@gmail.com',
  socialsEn: [{ name: 'Instagram', handle: '@m.moslehifard', url: INSTAGRAM_URL }],
  socialsFa: [{ name: 'اینستاگرام', handle: '@m.moslehifard', url: INSTAGRAM_URL }],
  addressesFa: [
    { label: 'آتلیه معماری', text: 'تهران، تجریش', mapUrl: '', embed: '' },
    { label: 'آتلیه هنری', text: 'تهران، قیطریه', mapUrl: '', embed: '' },
  ],
  addressesEn: [
    { label: 'Architecture studio', text: 'Tajrish, Tehran', mapUrl: '', embed: '' },
    { label: 'Art studio', text: 'Gheytarieh, Tehran', mapUrl: '', embed: '' },
  ],
  phones: [
    { display: '09124274133', href: '+989124274133' },
    { display: '021-22730054', href: '+982122730054' },
  ],
};

async function main() {
  const values = contactUpdateSchema.parse(FROM_OWNER);
  const existing = await contactRepo.get();

  if (existing) {
    await contactRepo.update(values);
    console.log('contact · updated with the owner’s addresses, phones, email and Instagram');
    return;
  }

  // No row yet (a fresh database): create it with every other field blank.
  await contactRepo.create({
    postcode: '',
    phone: '',
    phoneHref: '',
    email: '',
    press: '',
    lat: '',
    lng: '',
    addressEn: '',
    addressFa: '',
    districtEn: '',
    districtFa: '',
    cityEn: '',
    cityFa: '',
    countryEn: '',
    countryFa: '',
    hoursEn: '',
    hoursFa: '',
    careersEn: '',
    careersFa: '',
    socialsEn: [],
    socialsFa: [],
    addressesEn: [],
    addressesFa: [],
    phones: [],
    coverImage: null,
    coverAltEn: null,
    coverAltFa: null,
    galleryEn: [],
    galleryFa: [],
    ...values,
  } as Parameters<typeof contactRepo.create>[0]);
  console.log('contact · created with the owner’s addresses, phones, email and Instagram');
}

main()
  .then(() => {
    // The libSQL client holds an open handle; without this the process hangs.
    process.exit(0);
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
