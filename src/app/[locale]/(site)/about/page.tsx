// src/app/[locale]/(site)/about/page.tsx
/**
 * `/about` — the Studio section, brought back under this name. See `AboutScreen` for why it
 * does not render the (empty) `studio` record. The old `/studio` URL redirects here.
 *
 * It reads TWO things and hands them to the screen: the `about` record (`getAbout`, prompt
 * 35, cached under the `about` tag, `null` until the first save) and the visible team
 * (`getTeamMembers`, prompt 23, under `team`). Every field the record leaves empty falls
 * back to the dictionary, in the screen.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getIntl } from '@/common/i18n';
import { isLocale } from '@/common/i18n/routing';
import { localeAlternates } from '@/common/i18n/navigation';
import { getAbout } from '@/common/services/about-service';
import { getTeamMembers } from '@/common/services/team-member-service';
import { AboutScreen } from '@/modules/studio';

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { t } = getIntl(locale);
  const about = await getAbout(locale);
  return {
    title: t('nav.about'),
    description: about?.lead.trim() ? about.lead : t('about.lead'),
    alternates: localeAlternates(locale, '/about'),
  };
}

export default async function AboutPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const [about, team] = await Promise.all([getAbout(locale), getTeamMembers(locale)]);
  return <AboutScreen dictionary={getIntl(locale)} about={about} team={team} />;
}
