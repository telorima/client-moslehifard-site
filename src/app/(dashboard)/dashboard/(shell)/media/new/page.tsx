// src/app/(dashboard)/dashboard/(shell)/media/new/page.tsx
/** `/dashboard/media/new` — the create form. */
import type { Metadata } from 'next';
import { listProjectRows } from '@/common/services/project-service';
import { listTaxonomyRows } from '@/common/services/taxonomy-service';
import { listFilterAxisRows } from '@/common/services/filter-axis-service';
import { listFactLabelRows } from '@/common/services/fact-label-service';
import { getDashboardIntl, MediaForm, requireDashboardSession } from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('New media entry') };
}

export default async function NewMediaPage() {
  await requireDashboardSession();

  const [projects, axes, terms, factLabels] = await Promise.all([
    listProjectRows(),
    listFilterAxisRows('media'),
    listTaxonomyRows('media'),
    listFactLabelRows(),
  ]);
  return <MediaForm projectOptions={projects} axes={axes} terms={terms} factLabels={factLabels} />;
}
