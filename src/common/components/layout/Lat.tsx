// src/common/components/layout/Lat.tsx
/**
 * A run of text kept in its own direction inside Persian prose.
 *
 * Ported from `legacy/js/ui/panel.js:47`, where it was `lat()` — a one-line helper wrapped
 * around every outlet name, email address, phone number and coordinate pair the Persian
 * pages print. The rule it triggers is already in the ported stylesheet
 * (`common/styles/i18n.css`: `html.is-fa .lat { direction: ltr; unicode-bidi: isolate }`),
 * so this component exists to NAME the intent, not to restyle anything — inventing a
 * second class for it would leave the ported rule matching nothing.
 *
 * What goes wrong without it: the bidirectional algorithm reorders a Latin run against the
 * surrounding right-to-left text at a line boundary, so "ArchDaily، ۱۴۰۳" renders with the
 * comma on the wrong side, and "+98 21 2612 4180" comes apart into two reversed halves.
 * It is a no-op in English, which is why it is safe to apply unconditionally.
 *
 * ═══ TWO MODES, AND THE DIFFERENCE IS "IS IT ALWAYS LATIN?" (prompt 15) ═══════════
 * The ported rule answers a question with an assumption baked in: it FORCES `direction:
 * ltr`, which is correct only where the content is Latin in every record.
 *
 *  - DEFAULT — `<Lat>`: always-Latin content. A phone number, an email address, a social
 *    handle, a coordinate pair. `direction: ltr` is a fact about these, not a guess, and
 *    this is what the ported rule was written for.
 *  - `auto` — `<Lat auto>`: content that is Latin in SOME records and Persian in others.
 *    A media entry's `outlet` is the whole of this case: the seed data keeps "ArchDaily"
 *    beside Persian outlet names in the same column. Forcing `ltr` there renders a Persian
 *    outlet left-to-right on a Persian card, which is the bug prompt 15 fixes.
 *
 * ═══ WHY `auto` MUST DROP THE CLASS, NOT JUST ADD THE ATTRIBUTE ═══════════════════
 * This is the part that is easy to get wrong, so it is written down. `dir="auto"` works
 * through the UA stylesheet — `[dir="auto"] { unicode-bidi: isolate }`, with the DIRECTION
 * taken from the run's first strong character. `html.is-fa .lat { direction: ltr }` is an
 * AUTHOR rule, and author rules beat the UA rule the attribute maps to — so `<span
 * class="lat" dir="auto">` keeps rendering left-to-right and the attribute does nothing.
 *
 * So the class goes with the mode, and NOTHING IS LOST BY DROPPING IT. Both modes end up
 * at `unicode-bidi: isolate`; the only difference is where `direction` comes from — a
 * fixed `ltr` from the author rule, or the text itself from the attribute. Measured in
 * Chromium on `/fa/media`: "ArchDaily" computes `ltr; isolate`, "مجله معمار" computes
 * `rtl; isolate`, both inside the same `.card__meta`. The line-boundary scramble this
 * component exists to prevent is still prevented in both.
 *
 * The `font-family: var(--f-sans)` the `.lat` rule also carries is genuinely lost in `auto`
 * mode, and that is correct rather than a compromise: it exists to render a Latin run in
 * the Latin stack on a Persian page, and in this mode the run may not be Latin.
 */
export interface LatProps {
  children: React.ReactNode;
  /**
   * The run's direction is decided by its own first strong character rather than forced
   * to left-to-right. For content that is Latin in some records and Persian in others.
   *
   * See the header: this renders `dir="auto"` and NO `.lat` class, because the ported
   * author rule would otherwise override the attribute.
   */
  auto?: boolean;
}

export function Lat({ children, auto = false }: LatProps) {
  if (auto) return <span dir="auto">{children}</span>;
  return <span className="lat">{children}</span>;
}
