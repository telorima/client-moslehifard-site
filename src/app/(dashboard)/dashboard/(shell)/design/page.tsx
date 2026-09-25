// src/app/(dashboard)/dashboard/(shell)/design/page.tsx
/** `/dashboard/design` — the list. See `projects/page.tsx` for the pattern this repeats. */
import type { Metadata } from 'next';
import { listDesignWorkRows } from '@/common/services/design-work-service';
import { getTaxonomyUsage, listTaxonomyRows } from '@/common/services/taxonomy-service';
import { getFilterAxisUsage, listFilterAxisRows } from '@/common/services/filter-axis-service';
import {
  DesignWorkListScreen,
  getDashboardIntl,
  requireDashboardSession,
} from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('Design') };
}

type PageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function DashboardDesignPage({ searchParams }: PageProps) {
  await requireDashboardSession();

  const [rows, axes, terms, usage, axisUsage, params] = await Promise.all([
    listDesignWorkRows(),
    listFilterAxisRows('design'),
    listTaxonomyRows('design'),
    getTaxonomyUsage('design'),
    getFilterAxisUsage('design'),
    searchParams,
  ]);
  return (
    <DesignWorkListScreen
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
