// src/modules/dashboard/components/ShowCoverField.tsx
/**
 * THE COVER SWITCH (prompt 31) — "Show the cover image on this page", a checkbox in the "Page
 * layout" section of `DesignWorkForm` and `MediaForm`, above `DetailLayoutField`.
 *
 * On by default, and on for every record older than migration 0012. Off, the public page
 * leaves the cover out of its head plates and its viewer, so the PDF or the videos are the
 * first thing a visitor sees; the card on `/design` and `/media` keeps the cover either way.
 * Bound to `showCover` through react-hook-form, like every field — nothing is posted until
 * the record is saved through the existing Server Actions.
 *
 * One component for both editors, so the label and the help text cannot drift apart. It is
 * the form layer's `FormCheckbox`, not a new control.
 */
'use client';
import { FormCheckbox } from '@/common/components/form';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

/** The one field this component owns, whatever else the editor's values hold. */
interface ShowCoverValues {
  showCover: boolean;
}

export function ShowCoverField() {
  const { tr } = useDashboardIntl();
  return (
    <FormCheckbox<ShowCoverValues>
      name="showCover"
      label={tr('Show the cover image on this page')}
      description={tr(
        'Turn this off when the PDF or the videos should be the first thing a visitor sees. The card on the list page keeps its cover either way.',
      )}
    />
  );
}
