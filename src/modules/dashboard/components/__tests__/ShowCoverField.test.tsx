/**
 * `ShowCoverField` (prompt 31): the "Page layout" section's cover switch in `DesignWorkForm`
 * and `MediaForm` — a `FormCheckbox` bound to `showCover`, on by default, named in the
 * interface language, and toggling the form's value (nothing is posted until the record is
 * saved).
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useForm, useWatch } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { Form } from '@/common/components/form';
import { DashboardIntlProvider } from '../../i18n/DashboardIntlProvider';
import type { DashboardLocale } from '../../i18n/translate';
import { ShowCoverField } from '../ShowCoverField';

function Harness({
  showCover = true,
  locale = 'en',
}: {
  showCover?: boolean;
  locale?: DashboardLocale;
}) {
  const form = useForm<{ showCover: boolean }>({ defaultValues: { showCover } });
  const value = useWatch({ control: form.control, name: 'showCover' });
  return (
    <DashboardIntlProvider locale={locale}>
      <Form {...form}>
        <form noValidate>
          <ShowCoverField />
          <output data-testid="value">{String(value)}</output>
        </form>
      </Form>
    </DashboardIntlProvider>
  );
}

describe('ShowCoverField', () => {
  it('is a checked checkbox by default, and toggles the form value', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const box = screen.getByRole('checkbox', { name: 'Show the cover image on this page' });
    expect(box).toBeChecked();

    await user.click(box);
    expect(box).not.toBeChecked();
    expect(screen.getByTestId('value')).toHaveTextContent('false');

    // The label toggles it too.
    await user.click(screen.getByText('Show the cover image on this page'));
    expect(screen.getByTestId('value')).toHaveTextContent('true');
  });

  it('opens unchecked for a record whose cover is hidden', () => {
    render(<Harness showCover={false} />);
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('carries the help text', () => {
    render(<Harness />);
    expect(
      screen.getByText(/The card on the list page keeps its cover either way\./),
    ).toBeInTheDocument();
  });

  it('speaks Persian on the Persian dashboard', () => {
    render(<Harness locale="fa" />);
    expect(screen.getByRole('checkbox', { name: 'نمایش تصویر کاور در این صفحه' })).toBeChecked();
    expect(screen.getByText(/تصویر کاورش را نگه می‌دارد/)).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
