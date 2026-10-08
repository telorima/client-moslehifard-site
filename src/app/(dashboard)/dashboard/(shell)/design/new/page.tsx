// src/app/(dashboard)/dashboard/(shell)/design/new/page.tsx
/** `/dashboard/design/new` — the create form. See `projects/new/page.tsx`. */
import type { Metadata } from 'next';
import { listTaxonomyRows } from '@/common/services/taxonomy-service';
import { listFilterAxisRows } from '@/common/services/filter-axis-service';
import { listFactLabelRows } from '@/common/services/fact-label-service';
import { DesignWorkForm, getDashboardIntl, requireDashboardSession } from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('New design work') };
}

export default async function NewDesignWorkPage() {
  await requireDashboardSession();

  const [axes, terms, factLabels] = await Promise.all([
    listFilterAxisRows('design'),
    listTaxonomyRows('design'),
    listFactLabelRows(),
  ]);
  return <DesignWorkForm axes={axes} terms={terms} factLabels={factLabels} />;
}
