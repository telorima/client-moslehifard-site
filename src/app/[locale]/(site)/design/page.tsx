// src/app/[locale]/(site)/design/page.tsx
/**
 * The design index. Routing and composition only — the screen belongs to the module.
 */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getIntl } from '@/common/i18n';
import { isLocale } from '@/common/i18n/routing';
import { localeAlternates, localeHref } from '@/common/i18n/navigation';
import { parseFilterSelection, type RawSearchParams } from '@/common/utils/filters';
import { getDesignWorkFilters, listDesignWorks } from '@/common/services/design-work-service';
import { DesignScreen } from '@/modules/design';

type PageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawSearchParams>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { t } = getIntl(locale);
  // A bare title; the root layout's template supplies the suffix.
  return {
    title: t('nav.design'),
    description: t('cap.design'),
    alternates: localeAlternates(locale, '/design'),
  };
}

export default async function DesignPage({ params, searchParams }: PageProps) {
  // Independent, so one `Promise.all` rather than a waterfall whose latency is the sum.
  const [{ locale }, rawSearchParams] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();

  const [works, taxonomy] = await Promise.all([
    listDesignWorks(locale),
    getDesignWorkFilters(locale),
  ]);

  return (
    <DesignScreen
      works={works}
      taxonomy={taxonomy}
      selection={parseFilterSelection(rawSearchParams, taxonomy.axes)}
      basePath={localeHref(locale, '/design')}
      dictionary={getIntl(locale)}
    />
  );
}
