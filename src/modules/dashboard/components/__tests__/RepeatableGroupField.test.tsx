/**
 * `RepeatableGroupField`'s two column keys from prompt 37 — `wide` spans both columns of the
 * row, `rows` sets a multi-line column's height — and the two forms that use them:
 * `ContactForm`'s addresses (the map link and the embed) and `AboutForm`'s co-founders (the
 * biography), whose English and Persian lists are now stacked rather than side by side.
 *
 * A column without either key must render exactly as before, because every other caller
 * (`StudioForm`, `ProjectForm`, `DesignWorkForm`, `MediaForm`, …) passes neither.
 */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';
import { Form } from '@/common/components/form';
import type { ContactRow } from '@/common/schemas/contact';
import { getIntl } from '@/common/i18n';
import { DashboardIntlProvider } from '../../i18n/DashboardIntlProvider';
import type { AboutFallbacks } from '../../schemas/about-form';
import { RepeatableGroupField, type RepeatableGroupColumn } from '../RepeatableGroupField';

vi.mock('next/navigation', async importOriginal => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));
vi.mock('../../actions/contact-actions', () => ({ updateContactAction: vi.fn() }));
vi.mock('../../actions/about-actions', () => ({ updateAboutAction: vi.fn() }));

const { ContactForm } = await import('../ContactForm');
const { AboutForm } = await import('../AboutForm');

const COLUMNS: readonly RepeatableGroupColumn[] = [
  { key: 'plain', label: 'Plain' },
  { key: 'note', label: 'Note', multiline: true },
  { key: 'link', label: 'Link', wide: true },
  { key: 'body', label: 'Body', multiline: true, wide: true, rows: 7 },
];

type Values = { items: Record<string, string>[] };

function Harness() {
  const form = useForm<Values>({
    defaultValues: { items: [{ plain: '', note: '', link: '', body: '' }] },
  });
  return (
    <DashboardIntlProvider locale="en">
      <Form {...form}>
        <form noValidate>
          <RepeatableGroupField<Values>
            name="items"
            label="Items"
            columns={COLUMNS}
            emptyRow={{ plain: '', note: '', link: '', body: '' }}
            itemLabel="Item"
          />
        </form>
      </Form>
    </DashboardIntlProvider>
  );
}

const control = (name: string) => screen.getByRole('textbox', { name });
/** The element that is the row grid's item: the textarea, or the input's container. */
const cell = (name: string) => {
  const node = control(name);
  return node.tagName === 'TEXTAREA' ? node : (node.parentElement as HTMLElement);
};

describe('RepeatableGroupField — wide and rows (prompt 37)', () => {
  it('spans a wide column across the row, input and textarea alike', () => {
    render(<Harness />);
    expect(cell('Item 1 · Link')).toHaveClass('sm:col-span-2');
    expect(cell('Item 1 · Body')).toHaveClass('sm:col-span-2');
    expect(control('Item 1 · Body')).toHaveAttribute('rows', '7');
  });

  it('renders a column with neither key exactly as before: half the row, two rows', () => {
    render(<Harness />);
    expect(cell('Item 1 · Plain')).not.toHaveClass('sm:col-span-2');
    expect(cell('Item 1 · Plain').className).toBe('relative flex w-full items-center');
    expect(cell('Item 1 · Note')).not.toHaveClass('sm:col-span-2');
    expect(control('Item 1 · Note')).toHaveAttribute('rows', '2');
    // The row is still the two-column grid every caller has.
    expect(cell('Item 1 · Plain').parentElement).toHaveClass('grid', 'gap-2', 'sm:grid-cols-2');
  });
});

/** The two lists of a pair share one parent; it stacks them instead of a 2-column grid. */
function expectStacked(first: HTMLElement, second: HTMLElement) {
  const wrapper = commonParent(first, second);
  expect(wrapper.className).not.toMatch(/md:grid-cols-2/);
  expect(wrapper).toHaveClass('flex', 'flex-col');
  // English first, in document order.
  expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}

/** The nearest element holding both — the pair's wrapper. */
function commonParent(a: HTMLElement, b: HTMLElement): HTMLElement {
  let node: HTMLElement | null = a.parentElement;
  while (node && !node.contains(b)) node = node.parentElement;
  if (!node) throw new Error('no common parent');
  return node;
}

describe('ContactForm — the address lists', () => {
  const address = { label: 'Studio', text: 'Tajrish', mapUrl: '', embed: '' };
  const row = {
    id: 1,
    email: 'studio@example.com',
    socialsEn: [],
    socialsFa: [],
    addressesEn: [address],
    addressesFa: [{ ...address, label: 'آتلیه', text: 'تجریش' }],
    phones: [],
  } as unknown as ContactRow;

  it('makes the map link and the embed wide, the embed six rows, label and text half', () => {
    render(
      <DashboardIntlProvider locale="en">
        <ContactForm contact={row} />
      </DashboardIntlProvider>,
    );
    const embeds = screen.getAllByRole('textbox', { name: 'Address 1 · Map embed (optional)' });
    const links = screen.getAllByRole('textbox', { name: 'Address 1 · Google Maps link' });
    expect(embeds).toHaveLength(2);
    expect(links).toHaveLength(2);
    for (const embed of embeds) {
      expect(embed).toHaveClass('sm:col-span-2');
      expect(embed).toHaveAttribute('rows', '6');
      expect(embed).toHaveAttribute('dir', 'ltr');
    }
    for (const link of links) {
      expect(link.parentElement).toHaveClass('sm:col-span-2');
      expect(link).toHaveAttribute('dir', 'ltr');
    }
    for (const name of ['Address 1 · Label', 'Address 1 · Address']) {
      for (const input of screen.getAllByRole('textbox', { name })) {
        expect(input.parentElement).not.toHaveClass('sm:col-span-2');
      }
    }
  });

  it('stacks the English addresses above the Persian ones, the Persian list still rtl', () => {
    render(
      <DashboardIntlProvider locale="en">
        <ContactForm contact={row} />
      </DashboardIntlProvider>,
    );
    const [en, fa] = screen.getAllByRole('textbox', { name: 'Address 1 · Label' });
    expectStacked(en as HTMLElement, fa as HTMLElement);
    expect(en).toHaveValue('Studio');
    expect(fa).toHaveValue('آتلیه');
    expect(fa).toHaveAttribute('dir', 'rtl');
    expect(fa).toHaveAttribute('lang', 'fa');
  });
});

describe('AboutForm — the co-founder lists', () => {
  function fallbacks(): AboutFallbacks {
    const en = getIntl('en').t;
    const fa = getIntl('fa').t;
    return {
      leadEn: en('about.lead'),
      leadFa: fa('about.lead'),
      disciplinesEn: en('about.disciplineList'),
      disciplinesFa: fa('about.disciplineList'),
      basedEn: en('ui.tehran'),
      basedFa: fa('ui.tehran'),
      profileHeadingEn: en('about.profile'),
      profileHeadingFa: fa('about.profile'),
      nameEn: en('about.name'),
      nameFa: fa('about.name'),
      roleEn: en('about.role'),
      roleFa: fa('about.role'),
      bioEn: en('about.bio1'),
      bioFa: fa('about.bio1'),
      portraitAltEn: en('about.photoAlt'),
      portraitAltFa: fa('about.photoAlt'),
    };
  }

  async function renderWithOneEach() {
    const user = userEvent.setup();
    render(
      <DashboardIntlProvider locale="en">
        <AboutForm about={null} fallbacks={fallbacks()} />
      </DashboardIntlProvider>,
    );
    for (const add of screen.getAllByRole('button', { name: 'Add co-founder' })) {
      await user.click(add);
    }
  }

  it('makes the biography a wide, eight-row box; name and role stay side by side', async () => {
    await renderWithOneEach();
    const bios = screen.getAllByRole('textbox', { name: 'Co-founder 1 · Biography' });
    expect(bios).toHaveLength(2);
    for (const bio of bios) {
      expect(bio).toHaveClass('sm:col-span-2');
      expect(bio).toHaveAttribute('rows', '8');
    }
    for (const name of ['Co-founder 1 · Name', 'Co-founder 1 · Role']) {
      for (const input of screen.getAllByRole('textbox', { name })) {
        expect(input.parentElement).not.toHaveClass('sm:col-span-2');
      }
    }
  });

  it('stacks the English co-founders above the Persian ones', async () => {
    await renderWithOneEach();
    const [en, fa] = screen.getAllByRole('textbox', { name: 'Co-founder 1 · Name' });
    expectStacked(en as HTMLElement, fa as HTMLElement);
    expect(fa).toHaveAttribute('dir', 'rtl');
  });
});
