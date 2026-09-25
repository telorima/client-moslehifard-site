// src/app/(dashboard)/dashboard/(shell)/design/[slug]/page.tsx
/** `/dashboard/design/<slug>` — the edit form. See `projects/[slug]/page.tsx`. */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDesignWorkRow } from '@/common/services/design-work-service';
import { listTaxonomyRows } from '@/common/services/taxonomy-service';
import { listFactLabelRows } from '@/common/services/fact-label-service';
import { DesignWorkForm, getDashboardIntl, requireDashboardSession } from '@/modules/dashboard';

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const designWork = await getDesignWorkRow(slug);
  // The title in the interface language: a Persian tab title on an English screen (or the
  // reverse) is the kind of small wrongness nobody reports and everybody notices.
  const { isRTL } = await getDashboardIntl();
  return { title: (isRTL ? designWork?.titleFa : designWork?.titleEn) || slug };
}

export default async function EditDesignWorkPage({ params }: PageProps) {
  await requireDashboardSession();

  const { slug } = await params;
  const [designWork, terms, factLabels] = await Promise.all([
    getDesignWorkRow(slug),
    listTaxonomyRows('design'),
    listFactLabelRows(),
  ]);
  if (!designWork) notFound();

  return <DesignWorkForm designWork={designWork} terms={terms} factLabels={factLabels} />;
}
