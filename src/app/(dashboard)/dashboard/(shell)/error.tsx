// src/app/(dashboard)/dashboard/(shell)/error.tsx
/**
 * The failure boundary for every dashboard SCREEN, in the dashboard's chosen language.
 *
 * It sits inside the `(shell)` layout, so a screen that throws is replaced by this while the
 * navigation stays in place, and it is inside `DashboardIntlProvider`, so the wrapper already
 * carries the right `lang` and `dir`. It translates through `useUiText`, the design system's
 * hook that the provider fills with the dashboard's `tr`. That keeps this file off the
 * dashboard module's barrel, which re-exports `server-only` code a Client Component cannot
 * import.
 *
 * `(dashboard)/error.tsx` stays as the outer boundary for what this one cannot catch: the
 * `(shell)` layout itself (a boundary sits inside the subtree it guards) and the sign-in page.
 * It shows the status and the digest for the same reason that one does: the person reading
 * this is the one who can fix it.
 */
'use client';
import { useEffect } from 'react';
import Link from 'next/link';
import { ErrorState } from '@/common/components/feedback';
import { Button, useUiText } from '@/common/components/ds';
import { mapError } from '@/common/errors';
import { devError } from '@/common/observability/dev-log';

export default function DashboardScreenError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // Named `tr` like the dashboard's translator, which it is, so the Persian coverage test
  // (`modules/dashboard/__tests__/fa-coverage.test.ts`) checks these strings too.
  const tr = useUiText();

  useEffect(() => {
    devError('dashboard:screen-error-boundary', error, { digest: error.digest });
  }, [error]);

  return (
    <div className="flex flex-col items-start gap-6">
      <ErrorState
        error={mapError(error)}
        title={tr('This screen could not be loaded')}
        onRetry={reset}
        retryLabel={tr('Try again')}
      />

      {error.digest && (
        <p className="font-mono text-fs-xs tracking-flat-kavan text-t-xlo">
          {tr('digest')} {error.digest}
        </p>
      )}

      <Button variant="outline" size="sm" asChild>
        <Link href="/dashboard">{tr('Back to the dashboard')}</Link>
      </Button>
    </div>
  );
}
