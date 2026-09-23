// src/common/components/ds/UiText.tsx
'use client';
/**
 * A translator for the few words the design system writes ITSELF — the screen-reader
 * "(required)" on a label, a field's validation message — as opposed to the words a caller
 * passes in, which the caller has already translated.
 *
 * THE DEFAULT IS IDENTITY, and that is the point. The public site never mounts a provider,
 * so every control there renders exactly what it rendered before this file existed. The
 * dashboard mounts one (`DashboardIntlProvider`) because its interface language is chosen
 * per user, and a Zod message arrives as English from a schema the server shares.
 */
import * as React from 'react';

export type UiTranslate = (text: string) => string;

const identity: UiTranslate = text => text;

const UiTextContext = React.createContext<UiTranslate>(identity);

export function UiTextProvider({
  translate,
  children,
}: {
  translate: UiTranslate;
  children: React.ReactNode;
}) {
  return <UiTextContext.Provider value={translate}>{children}</UiTextContext.Provider>;
}

/** The nearest provider's translator, or identity when there is none. */
export function useUiText(): UiTranslate {
  return React.useContext(UiTextContext);
}
