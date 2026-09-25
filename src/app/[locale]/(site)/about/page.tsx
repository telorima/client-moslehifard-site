// src/app/[locale]/(site)/about/page.tsx
/**
 * `/about` — the Studio section, brought back under this name. See `AboutScreen` for why it
 * does not render the (empty) `studio` record. The old `/studio` URL redirects here.
 *
 * Since prompt 23 it reads ONE thing, the visible team (`getTeamMembers`, cached under the
 * `team` tag), and hands it to the screen; everything else on the page is the dictionary.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getIntl } from '@/common/i18n';
import { isLocale } from '@/common/i18n/routing';
import { localeAlternates } from '@/common/i18n/navigation';
import { getTeamMembers } from '@/common/services/team-member-service';
import { AboutScreen } from '@/modules/studio';

type PageProps = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { t } = getIntl(locale);
  return {
    title: t('nav.about'),
    description: t('about.lead'),
    alternates: localeAlternates(locale, '/about'),
  };
}

export default async function AboutPage({ params }: PageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const team = await getTeamMembers(locale);
  return <AboutScreen dictionary={getIntl(locale)} team={team} />;
}
