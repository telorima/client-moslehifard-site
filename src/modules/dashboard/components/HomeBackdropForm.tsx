// src/modules/dashboard/components/HomeBackdropForm.tsx
/**
 * The "Front page background" form (prompt 46) — the front page's photograph, one per
 * theme, on the `/dashboard/index-cards` screen above the five cards. One record, one form,
 * one submit, like `AboutForm`.
 *
 * Built from `RecordForm` and two `ImageUploadField`s, night first (the dark theme is the
 * site's default). An empty field shows its shipped photograph through `fallbackPreview` —
 * the same files `HomeBackdrop` falls back to — and saves as NULL, which is that file again.
 * The section heading is the screen's (`IndexCardListScreen`); this renders the form only.
 */
'use client';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { SHIPPED_DAY_SRC, SHIPPED_NIGHT_SRC } from '@/common/components/layout/HomeBackdrop';
import type { HomeBackdropRow } from '@/common/schemas/home-backdrop';
import { updateHomeBackdropAction } from '../actions/home-backdrop-actions';
import {
  HOME_BACKDROP_FORM_FIELDS,
  homeBackdropFormSchema,
  toHomeBackdropFormValues,
  type HomeBackdropFormValues,
} from '../schemas/home-backdrop-form';
import { RecordForm } from './RecordForm';
import { ImageUploadField } from './ImageUploadField';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';

export interface HomeBackdropFormProps {
  /** `null` until the first save — both fields then open empty, on the shipped files. */
  row: HomeBackdropRow | null;
}

export function HomeBackdropForm({ row }: HomeBackdropFormProps) {
  const router = useRouter();
  const { tr } = useDashboardIntl();
  const builtIn = tr('Built-in photograph — shown until you upload one');

  return (
    <RecordForm<HomeBackdropFormValues, void>
      resolver={zodResolver(homeBackdropFormSchema)}
      defaultValues={toHomeBackdropFormValues(row)}
      fields={HOME_BACKDROP_FORM_FIELDS}
      submitLabel={tr('Save')}
      successMessage={tr('Saved. The front page is already showing it.')}
      resetToSubmitted
      // With no row the form is a create seeded with valid (empty) defaults, as AboutForm's.
      allowPristine={row === null}
      onSave={values => updateHomeBackdropAction(values)}
      onSaved={() => router.refresh()}
    >
      <ImageUploadField<HomeBackdropFormValues>
        name="nightImage"
        label={tr('Night picture (dark theme)')}
        itemLabel={tr('night picture')}
        fallbackPreview={{ src: SHIPPED_NIGHT_SRC, label: builtIn }}
      />
      <ImageUploadField<HomeBackdropFormValues>
        name="dayImage"
        label={tr('Day picture (light theme)')}
        itemLabel={tr('day picture')}
        fallbackPreview={{ src: SHIPPED_DAY_SRC, label: builtIn }}
      />
    </RecordForm>
  );
}
