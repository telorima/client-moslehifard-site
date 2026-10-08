// src/app/(dashboard)/dashboard/(shell)/media/[slug]/page.tsx
/** `/dashboard/media/<slug>` — the edit form. */
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getMediaRow } from '@/common/services/media-service';
import { listProjectRows } from '@/common/services/project-service';
import { listTaxonomyRows } from '@/common/services/taxonomy-service';
import { listFilterAxisRows } from '@/common/services/filter-axis-service';
import { listFactLabelRows } from '@/common/services/fact-label-service';
import { getDashboardIntl, MediaForm, requireDashboardSession } from '@/modules/dashboard';

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const media = await getMediaRow(slug);
  // The title in the interface language: a Persian tab title on an English screen (or the
  // reverse) is the kind of small wrongness nobody reports and everybody notices.
  const { isRTL } = await getDashboardIntl();
  return { title: (isRTL ? media?.titleFa : media?.titleEn) || slug };
}

export default async function EditMediaPage({ params }: PageProps) {
  await requireDashboardSession();

  const { slug } = await params;
  const [media, projects, axes, terms, factLabels] = await Promise.all([
    getMediaRow(slug),
    listProjectRows(),
    listFilterAxisRows('media'),
    listTaxonomyRows('media'),
    listFactLabelRows(),
  ]);
  if (!media) notFound();

  return (
    <MediaForm
      media={media}
      projectOptions={projects}
      axes={axes}
      terms={terms}
      factLabels={factLabels}
    />
  );
}
