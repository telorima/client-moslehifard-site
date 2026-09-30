// src/modules/dashboard/schemas/detail-layout-form.ts
/**
 * The form fields behind a detail page's layout (prompt 28), shared by the design-work
 * and the media editors: the layout (`'vertical'` | `'split'`) and the section order — every
 * section key of the entity, once each. The form always holds the FULL order, even while
 * "split" is chosen and the list is hidden, so switching back shows the order the owner set.
 *
 * The same fields serve the form and the submission: neither carries anything a human types,
 * so there is no copy for the submission to shed. The write turns the default order into
 * NULL (`toSectionOrderColumn` in `@/common/schemas/detail-layout`). Since prompt 31 a third
 * field sits beside them: `showCover`, the page's cover switch.
 */
import { z } from 'zod';
import { DETAIL_LAYOUTS, isSectionPermutation } from '@/common/schemas/detail-layout';

export const layoutField = z.enum(DETAIL_LAYOUTS, 'Choose a layout.');

/**
 * Whether the page shows the cover (prompt 31) — a checkbox, `true` for a new record and for
 * every row older than migration 0012. Required on the submission, like the layout keys.
 */
export const showCoverField = z.boolean();

export const sectionOrderField = <const K extends string>(keys: readonly [K, ...K[]]) =>
  z
    .array(z.enum(keys))
    .refine(order => isSectionPermutation(keys, order), 'Every section must appear exactly once.');
