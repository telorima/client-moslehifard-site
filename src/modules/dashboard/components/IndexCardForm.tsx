// src/modules/dashboard/components/IndexCardForm.tsx
/**
 * One of the five index cards — the words and the picture on a column of the front page.
 *
 * Built from `RecordForm`, `LocaleFieldPair` and `ImageUploadField` exactly as `ProjectForm`
 * is, and shaped like the studio and contact editors: one record, one form, one submit, no
 * create and no delete. The difference from those two is only that there are five of them,
 * each reached at its own URL, because the reader meets them as five separate things.
 *
 * ─── WHAT AN EDITOR CANNOT CHANGE HERE, AND WHY THE FORM SAYS SO ──────────────────
 * The section's id, its URL and its generated drawing are constants in
 * `common/constants/site.ts` and are not on this form. They are referenced by the route
 * tree, by `.col[data-id]` in the ported CSS and by the shell transition, so a save that
 * could change one is a save that could delete a route. The header below states that in
 * one line rather than leaving somebody to wonder where the rest of the fields went.
 *
 * ─── THE FALLBACK IS SHOWN, NOT JUST IMPLEMENTED ──────────────────────────────────
 * Prompt 34: a card nobody has edited opens ALREADY FILLED IN with what the column shows
 * — the catalog wording in each language, and the built-in hover picture as the current one.
 * Before, it opened blank beside a column that visibly said PROJECTS with a photograph
 * behind it, which read as broken. The defaults are computed by the route and are not
 * written anywhere until the editor presses Save.
 *
 * ─── THE CAPTION FIELD IS GONE (prompt 20) ────────────────────────────────────────
 * The front page no longer shows a description line under a column's title — the owner
 * asked for it removed. The `caption_en` / `caption_fa` COLUMNS stay (AGENTS.md, decision
 * ii: the site no longer shows the words, so there is nothing to migrate away from, and
 * the column can come back if the owner asks), so a save still carries whatever is
 * already stored through unchanged; this form simply no longer offers a way to edit it.
 */
'use client';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import type { IndexCardRow } from '@/common/schemas/index-card';
import { updateIndexCardAction } from '../actions/index-card-actions';
import {
  INDEX_CARD_FORM_FIELDS,
  indexCardFormSchema,
  toIndexCardFormValues,
  type IndexCardFallbacks,
  type IndexCardFormValues,
} from '../schemas/index-card-form';
import { RecordForm, RecordFormCancel } from './RecordForm';
import { LocaleFieldPair } from './LocaleFieldPair';
import { ImageUploadField } from './ImageUploadField';
import { useDashboardIntl } from '../i18n/DashboardIntlProvider';
import { nodes } from '../i18n/interpolate';

const LIST_PATH = '/dashboard/index-cards';

export interface IndexCardFormProps {
  /** One of the five NAV ids. The ROUTE has already refused anything else. */
  sectionId: string;
  /** `null` when this section has no row yet — the first save writes one. */
  card: IndexCardRow | null;
  /** The public path this column leads to, for the header. */
  path: string;
  /** The column's name in the DASHBOARD's language, for the header only. */
  fallbackTitle: string;
  /**
   * What the front page shows in each language when the card holds nothing, computed by the
   * route from the catalogs. They start the fields filled in (prompt 34).
   */
  fallbacks: IndexCardFallbacks;
  /**
   * The built-in hover picture this column shows while nothing is uploaded — the night crop
   * of the backdrop (`ColumnShell`'s `hoverPicture`), a path under `public/`.
   */
  builtInPicture: string;
}

export function IndexCardForm({
  sectionId,
  card,
  path,
  fallbackTitle,
  fallbacks,
  builtInPicture,
}: IndexCardFormProps) {
  const router = useRouter();
  const { tr } = useDashboardIntl();

  return (
    <div className="flex max-w-[64rem] flex-col gap-8">
      <header className="flex flex-col gap-1">
        <h1 className="text-fs-xl tracking-tight-kavan text-t-hi uppercase">{fallbackTitle}</h1>
        <p className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">
          index_cards · {sectionId} · {tr('one column of the front page')}
        </p>
        <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
          {nodes(
            tr(
              'This edits the words and the picture on the column that leads to {path}. The section itself — its id, its URL and its generated drawing — is fixed in code, because the route tree and the shell transition are built on it.',
            ),
            {
              path: (
                <code dir="ltr" className="font-mono text-t-md">
                  {path}
                </code>
              ),
            },
          )}
        </p>
      </header>

      <RecordForm<IndexCardFormValues, void>
        resolver={zodResolver(indexCardFormSchema)}
        defaultValues={toIndexCardFormValues(card, fallbacks)}
        fields={INDEX_CARD_FORM_FIELDS}
        submitLabel={tr('Save changes')}
        successMessage={tr('Saved. The front page is already showing it, in both languages.')}
        resetToSubmitted
        onSave={values => updateIndexCardAction({ ...values, sectionId })}
        onSaved={() => router.refresh()}
        actions={
          <RecordFormCancel>
            <Link href={LIST_PATH}>{tr('Back to the five')}</Link>
          </RecordFormCancel>
        }
      >
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Words')}</h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'English on the left, Persian on the right. The fields start with the wording the column shows now, each language from its own: nothing is copied from the English into the Persian. Required in both languages.',
              )}
            </p>
          </div>

          <LocaleFieldPair<IndexCardFormValues>
            label={tr('Title')}
            en="titleEn"
            fa="titleFa"
            required
            description={tr('The word on the column. Empty falls back to “{fallback}”.', {
              fallback: fallbackTitle,
            })}
          />
        </section>

        <section className="flex flex-col gap-6 border-t border-rule pt-8">
          <div className="flex flex-col gap-1">
            <h2 className="text-fs-xs tracking-mid-kavan text-t-lo uppercase">{tr('Picture')}</h2>
            <p className="text-fs-xs tracking-flat-kavan text-t-xlo">
              {tr(
                'Optional. The picture the front page shows behind this column when the pointer is over it, on a large screen only, never on a phone or a tablet. A column with no picture shows its built-in one, a close-up of the front page photograph (one for each theme). Remove the picture to bring the built-in one back. A description is required in both languages for a picture you do add: it is what a reader who cannot see it gets instead, and the Persian one is not filled in from the English, because a Persian screen reader would read out an English sentence.',
              )}
            </p>
          </div>

          <ImageUploadField<IndexCardFormValues>
            name="coverImage"
            label={tr('Column picture')}
            itemLabel={tr('picture')}
            fallbackPreview={{
              src: builtInPicture,
              label: tr('Built-in picture — shown until you upload one'),
            }}
            description={tr(
              'Fills the whole column on hover, edge to edge, cropped to it, with the same frame and light sweep as the built-in one, in both themes. The column is tall and narrow (about 1 : 2.7), so a tall portrait picture of at least 1200 × 3000 crops best.',
            )}
          />

          <LocaleFieldPair<IndexCardFormValues>
            label={tr('Picture description')}
            en="coverAltEn"
            fa="coverAltFa"
            requiredWithImage="coverImage"
            description={tr(
              'What the photograph shows — read aloud in place of it. Required once there is a picture.',
            )}
          />
        </section>
      </RecordForm>
    </div>
  );
}
