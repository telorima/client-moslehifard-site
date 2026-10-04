// src/app/(dashboard)/dashboard/(shell)/about/page.tsx
/**
 * `/dashboard/about` — the singleton editor for `/about`'s content (prompt 35).
 *
 * A MISSING ROW IS NOT AN ERROR HERE, unlike `/dashboard/contact`: nothing is seeded, and
 * `/about` renders the message catalog until the first save. The form opens filled in with
 * that catalog wording and the first save creates the row.
 *
 * THE FALLBACKS ARE BUILT HERE, the way the index-card route builds its own (prompt 34): the
 * route holds the catalogs, and the client form reads none. Each language comes from its
 * own catalog, so the Persian default is never the English value.
 */
import type { Metadata } from 'next';
import { getIntl } from '@/common/i18n';
import { getAboutRow } from '@/common/services/about-service';
import { AboutForm, getDashboardIntl, requireDashboardSession } from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('About') };
}

export default async function DashboardAboutPage() {
  await requireDashboardSession();

  const about = await getAboutRow();
  const en = getIntl('en').t;
  const fa = getIntl('fa').t;

  return (
    <AboutForm
      about={about}
      fallbacks={{
        leadEn: en('about.lead'),
        leadFa: fa('about.lead'),
        disciplinesEn: en('about.disciplineList'),
        disciplinesFa: fa('about.disciplineList'),
        basedEn: en('ui.tehran'),
        basedFa: fa('ui.tehran'),
        profileHeadingEn: en('about.profile'),
        profileHeadingFa: fa('about.profile'),
        nameEn: en('about.name'),
        nameFa: fa('about.name'),
        roleEn: en('about.role'),
        roleFa: fa('about.role'),
        bioEn: `${en('about.bio1')}\n\n${en('about.bio2')}`,
        bioFa: `${fa('about.bio1')}\n\n${fa('about.bio2')}`,
        portraitAltEn: en('about.photoAlt'),
        portraitAltFa: fa('about.photoAlt'),
      }}
    />
  );
}
