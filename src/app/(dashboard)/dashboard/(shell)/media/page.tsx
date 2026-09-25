// src/app/(dashboard)/dashboard/(shell)/media/page.tsx
/** `/dashboard/media` — the list. */
import type { Metadata } from 'next';
import { listMediaRows } from '@/common/services/media-service';
import { getTaxonomyUsage, listTaxonomyRows } from '@/common/services/taxonomy-service';
import { getFilterAxisUsage, listFilterAxisRows } from '@/common/services/filter-axis-service';
import { getDashboardIntl, MediaListScreen, requireDashboardSession } from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('Media') };
}

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function DashboardMediaPage({ searchParams }: PageProps) {
  await requireDashboardSession();

  const [rows, axes, terms, usage, axisUsage, params] = await Promise.all([
    listMediaRows(),
    listFilterAxisRows('media'),
    listTaxonomyRows('media'),
    getTaxonomyUsage('media'),
    getFilterAxisUsage('media'),
    searchParams,
  ]);
  return (
    <MediaListScreen
      rows={rows}
      searchParams={params}
      axes={axes}
      terms={terms}
      usage={usage}
      axisUsage={axisUsage}
      intl={await getDashboardIntl()}
    />
  );
}
