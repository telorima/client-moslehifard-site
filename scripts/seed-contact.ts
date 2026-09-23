// scripts/seed-contact.ts — `npm run db:seed-contact`
//
// Fills the contact singleton from the studio's own card, `public/assets/mansoure FINAL-02.png`:
//
//   m.moslehifard@gmail.com · Instagram @m.moslehifard · 09124274133
//
// That is ALL the card says, so that is all this writes. The address, hours, careers copy,
// press inbox and coordinates stay whatever they are, and the contact page hides the blocks
// that are still blank. Anything else is entered in /dashboard/contact.
//
// Idempotent: it sets the same values every run. It touches the database only, not the
// running site's cache, so a deployed site shows the change after its next restart (or
// after any save of /dashboard/contact, which purges the `contact` tag).
//
// Run under `tsx --conditions=react-server` for the same reason as `seed-taxonomy.ts`.
import * as contactRepo from '../src/common/services/contact-repository';
import { contactUpdateSchema, type ContactUpdate } from '../src/common/schemas/contact';

const FROM_CARD: ContactUpdate = {
  phone: '0912 427 4133',
  phoneHref: '+989124274133',
  email: 'm.moslehifard@gmail.com',
  socialsEn: [{ name: 'Instagram', handle: '@m.moslehifard' }],
  socialsFa: [{ name: 'اینستاگرام', handle: '@m.moslehifard' }],
};

async function main() {
  const values = contactUpdateSchema.parse(FROM_CARD);
  const existing = await contactRepo.get();

  if (existing) {
    await contactRepo.update(values);
    console.log('contact · updated from the studio card');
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
    coverImage: null,
    coverAltEn: null,
    coverAltFa: null,
    galleryEn: [],
    galleryFa: [],
    ...values,
  } as Parameters<typeof contactRepo.create>[0]);
  console.log('contact · created from the studio card');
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
