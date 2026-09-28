/**
 * `DetailLayoutField` (prompt 28): the "Section order" list is there for the VERTICAL layout
 * only, and hidden — not cleared — for "split"; its buttons reorder the form's value, are
 * disabled at the ends, are named for their section and direction, and keep the focus on the
 * row that moved.
 */
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useForm, useWatch } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { Form } from '@/common/components/form';
import {
  DESIGN_SECTION_KEYS,
  type DesignSectionKey,
  type DetailLayout,
} from '@/common/schemas/detail-layout';
import { DashboardIntlProvider } from '../../i18n/DashboardIntlProvider';
import type { DashboardLocale } from '../../i18n/translate';
import { DetailLayoutField } from '../DetailLayoutField';

interface Values {
  layout: DetailLayout;
  sectionOrder: DesignSectionKey[];
}

const LABELS: Record<DesignSectionKey, string> = {
  description: 'Description',
  pdf: 'PDF',
  photos: 'Photos',
  facts: 'Facts',
  gallery: 'Gallery',
};

function Harness({
  layout = 'vertical',
  locale = 'en',
}: {
  layout?: DetailLayout;
  locale?: DashboardLocale;
}) {
  const form = useForm<Values>({
    defaultValues: { layout, sectionOrder: [...DESIGN_SECTION_KEYS] },
  });
  const order = useWatch({ control: form.control, name: 'sectionOrder' });
  return (
    <DashboardIntlProvider locale={locale}>
      <Form {...form}>
        <form noValidate>
          <DetailLayoutField<DesignSectionKey> sectionLabels={LABELS} />
          {/* The select is Radix's; its own tests cover choosing. This flips the value. */}
          <button
            type="button"
            onClick={() =>
              form.setValue('layout', form.getValues('layout') === 'split' ? 'vertical' : 'split')
            }
          >
            flip
          </button>
          {/* The form's value, out where a test can read it. */}
          <output data-testid="order">{order.join(',')}</output>
        </form>
      </Form>
    </DashboardIntlProvider>
  );
}

const rows = () =>
  within(screen.getByRole('list'))
    .getAllByRole('listitem')
    .map(item => item.dataset.section);

describe('DetailLayoutField', () => {
  it('shows the order list for "vertical" only, and keeps the order while it is hidden', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    expect(screen.getByRole('group', { name: 'Section order' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Move Description down' }));
    await user.click(screen.getByRole('button', { name: 'flip' }));
    expect(screen.queryByRole('group', { name: 'Section order' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Move / })).toBeNull();
    // Hidden, not cleared: the form still holds the order the owner set.
    expect(screen.getByTestId('order')).toHaveTextContent('pdf,description,photos,facts,gallery');

    await user.click(screen.getByRole('button', { name: 'flip' }));
    expect(rows()).toEqual(['pdf', 'description', 'photos', 'facts', 'gallery']);
  });

  it('renders no order list when the record opens as "split"', () => {
    render(<Harness layout="split" />);
    expect(screen.queryByRole('group', { name: 'Section order' })).toBeNull();
    expect(screen.getByRole('combobox', { name: /Layout/ })).toHaveTextContent('Two columns');
  });

  it('disables "up" on the first row and "down" on the last', () => {
    render(<Harness />);
    expect(screen.getByRole('button', { name: 'Move Description up' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Description down' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Move Gallery down' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Move Gallery up' })).toBeEnabled();
  });

  it('moves a section and keeps the focus on the moved row — the other button at an end', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'Move Facts up' }));
    expect(rows()).toEqual(['description', 'pdf', 'facts', 'photos', 'gallery']);
    expect(screen.getByRole('button', { name: 'Move Facts up' })).toHaveFocus();

    // By keyboard: Enter on the focused button moves it again.
    await user.keyboard('{Enter}');
    await user.keyboard('{Enter}');
    expect(rows()).toEqual(['facts', 'description', 'pdf', 'photos', 'gallery']);
    // "Up" is disabled at the top, so the focus lands on the same row's "down".
    expect(screen.getByRole('button', { name: 'Move Facts down' })).toHaveFocus();
    expect(screen.getByTestId('order')).toHaveTextContent('facts,description,pdf,photos,gallery');
    expect(screen.getByText('Facts: position 1 of 5')).toBeInTheDocument();
  });

  it('speaks Persian on a Persian dashboard', () => {
    render(<Harness locale="fa" />);
    expect(screen.getByRole('group', { name: 'ترتیب بخش‌ها' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /بالا/ }).length).toBeGreaterThan(0);
  });

  it('has no axe violations', async () => {
    const { container } = render(<Harness />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
