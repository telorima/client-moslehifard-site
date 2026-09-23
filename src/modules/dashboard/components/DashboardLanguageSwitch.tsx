// src/modules/dashboard/components/DashboardLanguageSwitch.tsx
/**
 * EN | فا, the same `ds/TabSwitch` the public masthead uses, so the two surfaces switch
 * language with one control.
 *
 * On the public site each segment is a LINK, because the language is a URL. Here it is a
 * SUBMIT BUTTON in a native form posting `setDashboardLocaleAction`, because the language
 * is a cookie. Server-rendered, no client JavaScript of its own, and it works before
 * hydration.
 */
import { TabSwitch, TabSwitchItem } from '@/common/components/ds';
import { localeValues, type Locale } from '@/common/schemas/locale';
import { setDashboardLocaleAction } from '../actions/locale-actions';

const LABEL: Record<Locale, string> = { en: 'EN', fa: 'فا' };
const NAME: Record<Locale, string> = { en: 'English', fa: 'فارسی' };

export interface DashboardLanguageSwitchProps {
  current: Locale;
  /** The group's accessible name, already in the current language. */
  label: string;
  className?: string;
}

export function DashboardLanguageSwitch({
  current,
  label,
  className,
}: DashboardLanguageSwitchProps) {
  return (
    <form action={setDashboardLocaleAction} className={className}>
      <TabSwitch aria-label={label}>
        {localeValues.map(locale => (
          <TabSwitchItem
            key={locale}
            type="submit"
            name="locale"
            value={locale}
            active={locale === current}
            lang={locale}
            // Each language is named in ITSELF, the convention for a language picker: a
            // reader who cannot read the current language can still find their own.
            aria-label={NAME[locale]}
            className="cursor-pointer"
          >
            {LABEL[locale]}
          </TabSwitchItem>
        ))}
      </TabSwitch>
    </form>
  );
}
