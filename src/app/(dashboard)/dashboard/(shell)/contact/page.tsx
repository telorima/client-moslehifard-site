// src/app/(dashboard)/dashboard/(shell)/contact/page.tsx
/** `/dashboard/contact` — the singleton editor for the public contact page's CONTENT. */
import type { Metadata } from 'next';
import { getContactRow } from '@/common/services/contact-service';
import { ContactForm, getDashboardIntl, nodes, requireDashboardSession } from '@/modules/dashboard';

export async function generateMetadata(): Promise<Metadata> {
  const { tr } = await getDashboardIntl();
  return { title: tr('Contact') };
}

export default async function DashboardContactPage() {
  await requireDashboardSession();

  const contact = await getContactRow();
  const { tr } = await getDashboardIntl();
  if (!contact) {
    return (
      <div className="flex flex-col gap-2">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{tr('Contact')}</h1>
        <p className="text-fs-sm text-t-lo">
          {nodes(
            tr(
              'The database has not been seeded yet, so there is no contact record to edit. Run {command} and reload this page.',
            ),
            {
              command: (
                <code dir="ltr" className="font-mono text-t-md">
                  npm run db:seed
                </code>
              ),
            },
          )}
        </p>
      </div>
    );
  }

  return <ContactForm contact={contact} />;
}
