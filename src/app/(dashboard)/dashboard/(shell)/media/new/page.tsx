// src/app/(dashboard)/dashboard/(shell)/media/new/page.tsx
/** `/dashboard/media/new` — the create form. */
import type { Metadata } from 'next';
import { listProjectRows } from '@/common/services/project-service';
import { listTaxonomyRows } from '@/common/services/taxonomy-service';
import { listFactLabelRows } from '@/common/services/fact-label-service';
import { getDashboardIntl, MediaForm, requireDashboardSession } from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('New media entry') };
}

export default async function NewMediaPage() {
  await requireDashboardSession();

  const [projects, terms, factLabels] = await Promise.all([
    listProjectRows(),
    listTaxonomyRows('media'),
    listFactLabelRows(),
  ]);
  return <MediaForm projectOptions={projects} terms={terms} factLabels={factLabels} />;
}
