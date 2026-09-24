// src/app/(dashboard)/dashboard/(shell)/fact-labels/page.tsx
/**
 * `/dashboard/fact-labels` — the labels of the extra rows in a detail page's facts table
 * (prompt 21). The route gates, reads the labels and their use counts from the UNCACHED
 * dashboard half of the service, and hands both to the module.
 */
import type { Metadata } from 'next';
import { getFactLabelUsage, listFactLabelRows } from '@/common/services/fact-label-service';
import {
  FactLabelListScreen,
  getDashboardIntl,
  requireDashboardSession,
} from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('Fact labels') };
}

export default async function DashboardFactLabelsPage() {
  // BEFORE the read — see `requireDashboardSession`.
  await requireDashboardSession();

  const [labels, usage] = await Promise.all([listFactLabelRows(), getFactLabelUsage()]);
  return <FactLabelListScreen labels={labels} usage={usage} />;
}
