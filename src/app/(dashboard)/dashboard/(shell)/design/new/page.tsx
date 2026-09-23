// src/app/(dashboard)/dashboard/(shell)/design/new/page.tsx
/** `/dashboard/design/new` — the create form. See `projects/new/page.tsx`. */
import type { Metadata } from 'next';
import { listTaxonomyRows } from '@/common/services/taxonomy-service';
import { DesignWorkForm, getDashboardIntl, requireDashboardSession } from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('New design work') };
}

export default async function NewDesignWorkPage() {
  await requireDashboardSession();

  const terms = await listTaxonomyRows('design');
  return <DesignWorkForm terms={terms} />;
}
