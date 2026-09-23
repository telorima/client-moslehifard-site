// src/modules/dashboard/i18n/interpolate.tsx
/**
 * Fill `{name}` placeholders in an ALREADY TRANSLATED sentence with React nodes — a
 * `<code>` path, a link — so the sentence is translated whole and each language puts the
 * node where its own word order needs it. Splitting a sentence around a node and
 * translating the halves would freeze the English word order into the Persian.
 *
 *   nodes(tr('The columns at {en} and {fa}.'), { en: <code>/en</code>, fa: <code>/fa</code> })
 *
 * A placeholder with no node is left as written, so a typo shows up on screen rather than
 * silently dropping a word.
 */
import { Fragment, type ReactNode } from 'react';

export function nodes(text: string, values: Readonly<Record<string, ReactNode>>): ReactNode[] {
  return text.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    const value = name !== undefined && name in values ? values[name] : part;
    return <Fragment key={index}>{value}</Fragment>;
  });
}
