// src/app/(dashboard)/dashboard/(shell)/team/page.tsx
/**
 * `/dashboard/team` — the people under the portrait on `/about` (prompt 23). The route gates,
 * reads every member from the UNCACHED dashboard half of the service, and hands them to the
 * module.
 */
import type { Metadata } from 'next';
import { listTeamMemberRows } from '@/common/services/team-member-service';
import {
  TeamMemberListScreen,
  getDashboardIntl,
  requireDashboardSession,
} from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('Team') };
}

export default async function DashboardTeamPage() {
  // BEFORE the read — see `requireDashboardSession`.
  await requireDashboardSession();

  return <TeamMemberListScreen members={await listTeamMemberRows()} />;
}
