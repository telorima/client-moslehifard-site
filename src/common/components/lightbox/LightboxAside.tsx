// src/common/components/lightbox/LightboxAside.tsx
'use client';
/**
 * Hands the viewer's sidebar its content: the record's title, its facts and its
 * description, shown beside the photograph at ≥1280px (prompt 19). Renders NOTHING in place.
 *
 * ═══ WHY A REGISTRATION, AND NOT A PROP ON THE GROUP ══════════════════════════════
 * `LightboxGroup` lives in the site LAYOUT and knows nothing about the record on the page.
 * A detail page renders this once; on mount it registers its content with the nearest
 * group, and on unmount it takes it back. The group renders it inside the viewer's portal,
 * so it sits inside the library's focus handling and closes with it.
 *
 * The content is SERVER-RENDERED: `facts` is the page's own `XFacts` component and
 * `children` the page's own description paragraphs, passed through opaque. So the sidebar
 * never carries a second, hand-written copy of the facts list, and only this thin leaf and
 * the More/Less toggle ship to the browser.
 *
 * ═══ THE CONTRACT ════════════════════════════════════════════════════════════════
 *  - One sidebar at a time. The LAST MOUNT WINS: a detail page mounting while the previous
 *    one is still leaving replaces it.
 *  - Unmounting clears the sidebar only if it is STILL the current one, so the page that
 *    is leaving cannot clear the one that just arrived.
 *  - With no group above it, it does nothing.
 *  - Only project, design and media detail pages render it. Every other surface (studio,
 *    about, contact, the dashboard) registers none, and its viewer is unchanged.
 *
 * ═══ THE BACK LINK AND THE SECOND FOLD (prompt 33) ════════════════════════════════
 * `back` is the page's own back link — its href and its words. The SIDEBAR renders it
 * (`LightboxSide`, as `BackLink` itself), above whichever view is showing, so it is the
 * first thing in the panel in the grid view too; it is not part of `content` for that reason.
 *
 * The description has its OWN More / Less fold, independent of the facts': a long
 * description is clipped to about six lines (`.lbx-fold--prose`) instead of pushing the panel
 * into a long scroll. A short one does not overflow and shows no toggle.
 */
import { use, useEffect, type ReactNode } from 'react';
import { LightboxContext } from './LightboxGroup';
import { LightboxFold } from './LightboxFold';

export interface LightboxAsideProps {
  /** The record's title: the sidebar's heading and its accessible name. */
  title: string;
  /**
   * The page's back link, as its own `BackLink` has it: `localeHref(locale, '/projects')` and
   * `t('ui.allProjects')` on a project, `/design` and `ui.allWorks`, `/media` and `ui.allMedia`.
   */
  back: { href: string; label: string };
  /** The record's facts table: the same `XFacts` component the page renders. */
  facts: ReactNode;
  /** The More / Less toggle's two words, already translated by the page. */
  moreLabel: string;
  lessLabel: string;
  /**
   * The description: the same paragraphs the page renders in its `.prose`. `null` for a record
   * with none (prompt 24 emptied the imported projects' descriptions into fact rows), and then
   * the sidebar has no empty `.prose` block either, exactly as the page has none.
   */
  children: ReactNode;
}

export function LightboxAside({
  title,
  back,
  facts,
  moreLabel,
  lessLabel,
  children,
}: LightboxAsideProps) {
  const group = use(LightboxContext);

  const { href, label } = back;

  useEffect(() => {
    if (!group) return;
    return group.registerAside({
      title,
      back: { href, label },
      content: (
        <>
          <h2 className="lbx-aside__title">{title}</h2>
          <LightboxFold moreLabel={moreLabel} lessLabel={lessLabel}>
            {facts}
          </LightboxFold>
          {children != null && (
            <LightboxFold moreLabel={moreLabel} lessLabel={lessLabel} variant="prose">
              <div className="prose">{children}</div>
            </LightboxFold>
          )}
        </>
      ),
    });
  }, [group, title, href, label, facts, moreLabel, lessLabel, children]);

  return null;
}
