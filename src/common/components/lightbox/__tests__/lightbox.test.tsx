import {
  act,
  render,
  screen,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState, type ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SiteMotion } from '../../layout/SiteMotion';
import { LightboxAside } from '../LightboxAside';
import { LightboxGroup, useLightboxGroup, type LightboxContextValue } from '../LightboxGroup';
import { LightboxTrigger } from '../LightboxTrigger';
import { headerText, imageTitle } from '../header-text';
import { buildSlide } from '../slides';

/* The sidebar's back link is `BackLink`, a `next/link`; the rail's language switch is
   next-intl's `Link`. Both are plain anchors here: what is under test is what the viewer
   does around them (prompt 33), not the routers' own machinery, which has its own tests. */
vi.mock('next/link', () => ({
  // Every other prop is passed through: the sidebar's logo (prompt 37) is named by its
  // `aria-label`.
  default: ({
    href,
    children,
    ...props
  }: { href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));
vi.mock('@/common/i18n/navigation', () => ({
  usePathname: () => '/projects/adib-apartment',
  Link: ({
    locale,
    href,
    children,
    ...props
  }: { locale: string; href: string; children: ReactNode } & Record<string, unknown>) => (
    <a href={`/${locale}${href}`} {...props}>
      {children}
    </a>
  ),
}));

/* Plain <img> stand-ins for the `next/image` the pages pass through — the trigger only
   ever sees its children as opaque content. */
function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <LightboxTrigger src={src} alt={alt}>
      {/* eslint-disable-next-line @next/next/no-img-element -- test stand-in for next/image */}
      <img src={src} alt={alt} />
    </LightboxTrigger>
  );
}

describe('LightboxTrigger', () => {
  it('is a button named by the picture it wraps, with no axe violations', async () => {
    const { container } = render(
      <LightboxGroup>
        <Photo src="/a.webp" alt="North elevation" />
      </LightboxGroup>,
    );
    expect(screen.getByRole('button', { name: 'North elevation' })).toHaveAttribute(
      'aria-haspopup',
      'dialog',
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('renders the picture alone, with no dead button, when there is no group', () => {
    render(<Photo src="/a.webp" alt="North elevation" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('img', { name: 'North elevation' })).toBeInTheDocument();
  });

  it('renders the picture alone when disabled, and takes `label` as its name otherwise', () => {
    render(
      <LightboxGroup>
        <LightboxTrigger src="/b.webp" alt="cover" label="View cover larger" enabled={false}>
          <span>busy</span>
        </LightboxTrigger>
        <LightboxTrigger src="/c.webp" alt="cover" label="View cover larger">
          <span aria-hidden="true">thumb</span>
        </LightboxTrigger>
      </LightboxGroup>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'View cover larger' })).toBeInTheDocument();
  });
});

describe('LightboxGroup', () => {
  it('opens on the clicked picture, in a set ordered by the page, not by mount', async () => {
    const user = userEvent.setup();
    render(
      <LightboxGroup>
        <section>
          <Photo src="/1.webp" alt="First" />
        </section>
        <section>
          <Photo src="/2.webp" alt="Second" />
          <Photo src="/3.webp" alt="Third" />
        </section>
      </LightboxGroup>,
    );

    await user.click(screen.getByRole('button', { name: 'Second' }));

    const dialog = await screen.findByRole('dialog');
    // The current slide is announced as "2 of 3": the set is all three pictures, and the
    // one clicked is the second of them in document order.
    expect(dialog.querySelector('[aria-label="2 of 3"]')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Next' })).toBeInTheDocument();
  });

  it('carries the strip and the header row, and ONLY fullscreen and close', async () => {
    const user = userEvent.setup();
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
        <Photo src="/3.webp" alt="Third" />
      </LightboxGroup>,
    );
    await user.click(screen.getByRole('button', { name: 'First' }));
    const dialog = await screen.findByRole('dialog');

    // The strip: one thumbnail per picture, each an optimizer URL, never the original.
    const strip = dialog.querySelector('.yarl__thumbnails_track');
    expect(strip).not.toBeNull();
    const thumbs = strip!.querySelectorAll('img');
    expect(thumbs).toHaveLength(3);
    for (const img of thumbs) expect(img.getAttribute('src')).toMatch(/^\/_next\/image\?url=/);

    // The toolbar is fullscreen and close since prompt 33: no zoom buttons (zooming stays,
    // by wheel, pinch and double tap). Fullscreen hides where the browser has no Fullscreen
    // API, which includes jsdom; the browser pass covers it.
    const toolbar = [...dialog.querySelectorAll('.yarl__toolbar button')].map(button =>
      button.getAttribute('aria-label'),
    );
    expect(toolbar).toEqual(['Close']);
    expect(screen.queryByRole('button', { name: 'Zoom in' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Zoom out' })).toBeNull();
    // The close button is the library's own, carrying the class `route.css` hides where the
    // sidebar is shown.
    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('lbx-close', 'yarl__button');

    // Nothing is drawn over the photograph (prompt 22): no caption scrim, no counter of the
    // library's own. The header row says it instead, the picture's own alt as its title.
    expect(
      dialog.querySelector('.yarl__slide_captions_container, .yarl__slide_description'),
    ).toBeNull();
    expect(dialog.querySelector('.yarl__counter')).toBeNull();
    expect(dialog.querySelector('.lbx-head')).toHaveTextContent('1 of 3 - First');
  });

  it('never hands the carousel the original upload', async () => {
    // The originals run to 9449 px; decoding a few of them at once crashed a phone's tab.
    const user = userEvent.setup();
    render(
      <LightboxGroup>
        <Photo src="/api/media/2026/09/big.webp" alt="Plan" />
        <Photo src="/api/media/2026/09/other.webp" alt="Section" />
      </LightboxGroup>,
    );
    await user.click(screen.getByRole('button', { name: 'Plan' }));
    const dialog = await screen.findByRole('dialog');
    const slides = [...dialog.querySelectorAll('.yarl__carousel .yarl__slide_image')];
    expect(slides.length).toBeGreaterThan(0);
    for (const img of slides) {
      expect(img.getAttribute('src')).toMatch(/^\/_next\/image\?url=/);
      // jsdom loads no image, so the page copy has no shape and the slide is the one
      // fallback copy.
      expect(img.getAttribute('src')).toContain('w=1920');
    }
  });

  it('offers copies up to 2048 wide, never 3840, once the shape is known', () => {
    // The 3840 copy took 17 to 20 seconds of server CPU per photograph to make, and allowed
    // a 7680 px wide zoom (AGENTS.md, prompt 22).
    const trigger = document.createElement('button');
    const img = document.createElement('img');
    Object.defineProperty(img, 'naturalWidth', { value: 1200 });
    Object.defineProperty(img, 'naturalHeight', { value: 900 });
    trigger.append(img);

    const slide = buildSlide('/api/media/2026/09/big.webp', 'Plan', trigger);
    expect(slide.srcSet?.map(copy => copy.width)).toEqual([640, 1080, 1920, 2048]);
    expect(slide.srcSet?.at(-1)?.height).toBe(1536);
    expect([slide.width, slide.height]).toEqual([2048, 1536]);
    for (const copy of slide.srcSet ?? []) {
      expect(copy.src).toMatch(/^\/_next\/image\?url=/);
      expect(copy.src).not.toContain('w=3840');
    }
    // The alt is the header's image title; no caption is carried any more.
    expect(slide).not.toHaveProperty('description');
  });

  it('shows no previous and next for a single picture', async () => {
    const user = userEvent.setup();
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="Only" />
      </LightboxGroup>,
    );
    await user.click(screen.getByRole('button', { name: 'Only' }));
    await screen.findByRole('dialog');
    expect(screen.queryByRole('button', { name: 'Previous' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    // Nothing to move between: no strip of one, no "1 of 1", no slideshow. No zoom buttons
    // either (prompt 33), and the X is there.
    expect(document.querySelector('.yarl__thumbnails_track')).toBeNull();
    expect(document.querySelector('.lbx-head')).toHaveTextContent(/^Only$/);
    expect(screen.queryByRole('button', { name: 'Zoom in' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Close' })).toHaveClass('lbx-close');
  });

  it('uses the labels it is given, so the Persian site speaks Persian', async () => {
    const user = userEvent.setup();
    render(
      <LightboxGroup labels={{ Close: 'بستن', Lightbox: 'نمایشگر تصویر' }}>
        <Photo src="/1.webp" alt="Only" />
      </LightboxGroup>,
    );
    await user.click(screen.getByRole('button', { name: 'Only' }));
    expect(await screen.findByRole('dialog', { name: 'نمایشگر تصویر' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'بستن' })).toBeInTheDocument();
  });
});

/* A detail page's sidebar, as the three detail pages hand it over: the facts are the page's
   own table component and the description its own paragraphs. */
function Aside({ title = 'Adib Apartment' }: { title?: string }) {
  return (
    <LightboxAside
      title={title}
      back={{ href: '/en/projects', label: 'All projects' }}
      moreLabel="More"
      lessLabel="Less"
      facts={
        <div className="spec">
          <div className="spec__row">
            <span className="spec__k">Status</span>
            <span className="spec__v">Completed</span>
          </div>
        </div>
      }
    >
      <p>A courtyard cut through the block.</p>
    </LightboxAside>
  );
}

async function openFirst() {
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'First' }));
  return { user, dialog: await screen.findByRole('dialog') };
}

describe('LightboxAside', () => {
  it('renders nothing in the page, and its content inside the viewer', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
        <Aside />
      </LightboxGroup>,
    );
    // Nothing in place: the page has no second heading before the viewer opens.
    expect(screen.queryByRole('heading', { name: 'Adib Apartment' })).toBeNull();

    const { dialog } = await openFirst();
    const region = within(dialog).getByRole('region', { name: 'Adib Apartment' });
    expect(within(region).getByRole('heading', { name: 'Adib Apartment' })).toBeInTheDocument();
    expect(region.querySelector('.spec')).toHaveTextContent('Completed');
    expect(region.querySelector('.prose')).toHaveTextContent('A courtyard cut through the block.');
    // The class every narrowing rule is scoped under.
    expect(dialog).toHaveClass('lbx--aside');
    expect(await axe(dialog)).toHaveNoViolations();
  });

  it('adds nothing to a viewer whose page registered no sidebar', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(dialog.querySelector('.lbx-side')).toBeNull();
    expect(dialog).not.toHaveClass('lbx--aside');
    // The strip is still there: nothing about this viewer changed.
    expect(dialog.querySelector('.yarl__thumbnails_track')).not.toBeNull();
  });

  it('keeps the LAST sidebar mounted, and an unmount clears only its own', async () => {
    function Page({ first, second }: { first: boolean; second: boolean }) {
      return (
        <LightboxGroup>
          <Photo src="/1.webp" alt="First" />
          {first && <Aside title="Leaving" />}
          {second && <Aside title="Arriving" />}
        </LightboxGroup>
      );
    }
    const { rerender } = render(<Page first second={false} />);
    // The next page mounts while the previous one is still there, then the previous leaves.
    rerender(<Page first second />);
    rerender(<Page first={false} second />);

    const { dialog } = await openFirst();
    expect(within(dialog).getByRole('region', { name: 'Arriving' })).toBeInTheDocument();
    expect(within(dialog).queryByRole('region', { name: 'Leaving' })).toBeNull();
  });

  it('shows the single-photograph viewer its sidebar too', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(within(dialog).getByRole('region', { name: 'Adib Apartment' })).toBeInTheDocument();
  });
});

describe('LightboxFold (the More / Less toggle)', () => {
  const restore: (() => void)[] = [];
  afterEach(() => {
    while (restore.length) restore.pop()!();
  });

  /** jsdom lays nothing out; give the fold's clipped box the heights a browser would. */
  function measureFold(scroll: number, client: number) {
    for (const [key, value] of [
      ['scrollHeight', scroll],
      ['clientHeight', client],
    ] as const) {
      // jsdom declares both on `Element.prototype`; this shadows them one level down.
      const original = Object.getOwnPropertyDescriptor(Element.prototype, key)!;
      Object.defineProperty(HTMLElement.prototype, key, {
        configurable: true,
        get(this: HTMLElement) {
          return this.classList.contains('lbx-fold__body') ? value : original.get!.call(this);
        },
      });
      restore.push(() => delete (HTMLElement.prototype as Partial<HTMLElement>)[key]);
    }
  }

  it('is absent when the facts fit', async () => {
    measureFold(80, 80);
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(within(dialog).queryByRole('button', { name: 'More' })).toBeNull();
  });

  it('appears when they overflow, and opens and closes the list', async () => {
    measureFold(240, 110);
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { user, dialog } = await openFirst();
    // The facts' fold: the description has its own, measured the same here (tested below).
    const facts = dialog.querySelector<HTMLElement>('.lbx-fold:not(.lbx-fold--prose)')!;
    const more = within(facts).getByRole('button', { name: 'More' });
    const body = facts.querySelector('.lbx-fold__body')!;
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(more).toHaveAttribute('aria-controls', body.id);

    await user.click(more);
    const less = within(facts).getByRole('button', { name: 'Less' });
    expect(less).toHaveAttribute('aria-expanded', 'true');
    expect(body).toHaveAttribute('data-open');

    await user.click(less);
    expect(within(facts).getByRole('button', { name: 'More' })).toBeInTheDocument();
    expect(body).not.toHaveAttribute('data-open');
    expect(await axe(dialog)).toHaveNoViolations();
  });

  it('gives the description a fold of its own, opened independently (prompt 33)', async () => {
    measureFold(240, 110);
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { user, dialog } = await openFirst();
    const prose = dialog.querySelector<HTMLElement>('.lbx-fold--prose')!;
    const facts = dialog.querySelector<HTMLElement>('.lbx-fold:not(.lbx-fold--prose)')!;
    // The description's paragraphs are inside its fold's clipped box, after the facts' fold.
    expect(prose.querySelector('.lbx-fold__body > .prose')).toHaveTextContent(
      'A courtyard cut through the block.',
    );
    expect(facts.compareDocumentPosition(prose) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    await user.click(within(prose).getByRole('button', { name: 'More' }));
    expect(prose.querySelector('.lbx-fold__body')).toHaveAttribute('data-open');
    expect(facts.querySelector('.lbx-fold__body')).not.toHaveAttribute('data-open');
    expect(within(facts).getByRole('button', { name: 'More' })).toBeInTheDocument();
  });

  it('shows no description fold for a record with no description', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <LightboxAside
          title="Adib Apartment"
          back={{ href: '/en/projects', label: 'All projects' }}
          moreLabel="More"
          lessLabel="Less"
          facts={<div className="spec" />}
        >
          {null}
        </LightboxAside>
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(dialog.querySelector('.lbx-fold--prose')).toBeNull();
    expect(dialog.querySelector('.prose')).toBeNull();
  });
});

describe('the sidebar rail and its grid', () => {
  function Set3({ lang }: { lang?: 'fa' }) {
    const fa = lang === 'fa';
    return (
      <div dir={fa ? 'rtl' : 'ltr'} lang={fa ? 'fa' : 'en'}>
        <LightboxGroup
          counterSeparator={fa ? 'از' : 'of'}
          labels={fa ? { Close: 'بستن', Lightbox: 'نمایشگر تصویر' } : undefined}
          sideLabels={fa ? { details: 'مشخصات', allPhotos: 'همه‌ی عکس‌ها' } : undefined}
        >
          <Photo src="/api/media/1.webp" alt="First" />
          <Photo src="/api/media/2.webp" alt="Second" />
          <Photo src="/api/media/3.webp" alt="Third" />
          <Aside />
        </LightboxGroup>
      </div>
    );
  }

  it('has two labelled buttons, Details pressed, and speaks Persian on /fa', async () => {
    render(<Set3 lang="fa" />);
    const { dialog } = await openFirst();
    const details = within(dialog).getByRole('button', { name: 'مشخصات' });
    const grid = within(dialog).getByRole('button', { name: 'همه‌ی عکس‌ها' });
    expect(details).toHaveAttribute('aria-pressed', 'true');
    expect(grid).toHaveAttribute('aria-pressed', 'false');
    // Details first, then All photographs; no share button of any kind.
    const rail = [...dialog.querySelectorAll('.lbx-rail button')].map(b =>
      b.getAttribute('aria-label'),
    );
    expect(rail).toEqual(['مشخصات', 'همه‌ی عکس‌ها']);
    expect(details).toHaveAttribute('aria-controls', dialog.querySelector('.lbx-aside')!.id);
    expect(await axe(dialog)).toHaveNoViolations();
  });

  it('shows a button per photograph, each a thumbnail, never the original', async () => {
    render(<Set3 />);
    const { user, dialog } = await openFirst();
    await user.click(within(dialog).getByRole('button', { name: 'All photographs' }));

    const panel = within(dialog).getByRole('region', { name: 'All photographs' });
    const cells = within(panel).getAllByRole('button');
    expect(cells.map(cell => cell.getAttribute('aria-label'))).toEqual([
      '1 of 3',
      '2 of 3',
      '3 of 3',
    ]);
    for (const cell of cells) {
      const src = cell.querySelector('img')!.getAttribute('src')!;
      expect(src).toMatch(/^\/_next\/image\?url=/);
      expect(src).not.toMatch(/^\/api\/media/);
    }
    expect(cells[0]).toHaveAttribute('aria-current', 'true');
    // The details are swapped out, not stacked under the grid.
    expect(panel.querySelector('.spec')).toBeNull();
    expect(await axe(dialog)).toHaveNoViolations();
  });

  it('moves the carousel to the photograph a cell names, and marks it', async () => {
    render(<Set3 />);
    const { user, dialog } = await openFirst();
    await user.click(within(dialog).getByRole('button', { name: 'All photographs' }));
    // Inside the grid: the strip's own buttons (hidden by CSS at this width) share the names.
    const grid = within(within(dialog).getByRole('region', { name: 'All photographs' }));
    await user.click(grid.getByRole('button', { name: '3 of 3' }));

    expect(dialog.querySelector('.yarl__slide_current')).toHaveAttribute('aria-label', '3 of 3');
    expect(dialog.querySelector('.lbx-head')).toHaveTextContent('3 of 3 - Adib Apartment - Third');
    expect(grid.getByRole('button', { name: '3 of 3' })).toHaveAttribute('aria-current', 'true');
    expect(grid.getByRole('button', { name: '1 of 3' })).not.toHaveAttribute('aria-current');
  });

  it('follows the carousel: a step with the Next button moves the mark', async () => {
    render(<Set3 />);
    const { user, dialog } = await openFirst();
    await user.click(within(dialog).getByRole('button', { name: 'All photographs' }));
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    const grid = within(within(dialog).getByRole('region', { name: 'All photographs' }));
    expect(await grid.findByRole('button', { name: '2 of 3', current: true })).toBeInTheDocument();
  });

  it('is back on Details every time the viewer opens', async () => {
    render(<Set3 />);
    const { user, dialog } = await openFirst();
    await user.click(within(dialog).getByRole('button', { name: 'All photographs' }));
    await user.click(within(dialog).getByRole('button', { name: 'Close' }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));

    await user.click(screen.getByRole('button', { name: 'Second' }));
    const reopened = await screen.findByRole('dialog');
    expect(within(reopened).getByRole('button', { name: 'Details' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(reopened.querySelector('.lbx-grid')).toBeNull();
    expect(within(reopened).getByRole('region', { name: 'Adib Apartment' })).toBeInTheDocument();
  });

  it('renders no rail and no grid without a sidebar', async () => {
    render(
      <LightboxGroup sideLabels={{ details: 'Details', allPhotos: 'All photographs' }}>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(within(dialog).queryByRole('button', { name: 'Details' })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'All photographs' })).toBeNull();
    expect(dialog.querySelector('.lbx-rail, .lbx-grid')).toBeNull();
  });
});

describe('the header row (prompt 22)', () => {
  it('reads "1 of 3 - <record title> - <image title>" when a sidebar is registered', async () => {
    render(
      <LightboxGroup counterSeparator="of">
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Adib Apartment — design 3" />
        <Photo src="/3.webp" alt="Third" />
        <Aside />
      </LightboxGroup>,
    );
    const { user, dialog } = await openFirst();
    const head = dialog.querySelector('.lbx-head__text')!;
    expect(head).toHaveTextContent(/^1 of 3 - Adib Apartment - First$/);
    // One line, cut with an ellipsis: the whole of it is the title attribute.
    expect(head).toHaveAttribute('title', '1 of 3 - Adib Apartment - First');

    // An alt that repeats the record title before a dash is cut to what follows it.
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    expect(head).toHaveTextContent(/^2 of 3 - Adib Apartment - design 3$/);
    expect(await axe(dialog)).toHaveNoViolations();
  });

  it('reads "1 of 3 - <alt>" with no sidebar', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
        <Photo src="/3.webp" alt="Third" />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(dialog.querySelector('.lbx-head')).toHaveTextContent(/^1 of 3 - First$/);
    expect(await axe(dialog)).toHaveNoViolations();
  });

  it('has no counter for a single photograph', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(dialog.querySelector('.lbx-head')).toHaveTextContent(/^Adib Apartment - First$/);
  });

  it('leaves out an alt that is only digits', async () => {
    const user = userEvent.setup();
    render(
      <LightboxGroup>
        <LightboxTrigger src="/1.webp" alt="1" label="First">
          <span aria-hidden="true">1</span>
        </LightboxTrigger>
        <LightboxTrigger src="/2.webp" alt="۲" label="Second">
          <span aria-hidden="true">2</span>
        </LightboxTrigger>
        <Aside />
      </LightboxGroup>,
    );
    await user.click(screen.getByRole('button', { name: 'First' }));
    const dialog = await screen.findByRole('dialog');
    const head = dialog.querySelector('.lbx-head')!;
    expect(head).toHaveTextContent(/^1 of 2 - Adib Apartment$/);
    await user.click(within(dialog).getByRole('button', { name: 'Next' }));
    expect(head).toHaveTextContent(/^2 of 2 - Adib Apartment$/);
  });

  it('speaks Persian, with Persian digits, on /fa', async () => {
    const user = userEvent.setup();
    render(
      <div dir="rtl" lang="fa">
        <LightboxGroup
          locale="fa"
          counterSeparator="از"
          labels={{ Close: 'بستن', Lightbox: 'نمایشگر تصویر' }}
        >
          <Photo src="/1.webp" alt="ساختمان مسکونی سرو — طراحی ۱" />
          <Photo src="/2.webp" alt="ساختمان مسکونی سرو — طراحی ۲" />
          <Photo src="/3.webp" alt="ساختمان مسکونی سرو — طراحی ۳" />
          <Aside title="ساختمان مسکونی سرو" />
        </LightboxGroup>
      </div>,
    );
    await user.click(screen.getByRole('button', { name: 'ساختمان مسکونی سرو — طراحی ۲' }));
    const dialog = await screen.findByRole('dialog', { name: 'نمایشگر تصویر' });
    expect(dialog.querySelector('.lbx-head')).toHaveTextContent(
      /^۲ از ۳ - ساختمان مسکونی سرو - طراحی ۲$/,
    );
    expect(await axe(dialog)).toHaveNoViolations();
  });
});

describe('headerText and imageTitle', () => {
  it('joins only the segments that exist', () => {
    expect(
      headerText({
        index: 1,
        total: 13,
        of: 'of',
        recordTitle: 'Sarv Residence',
        alt: 'Sarv Residence — design 3',
      }),
    ).toBe('2 of 13 - Sarv Residence - design 3');
    expect(headerText({ index: 0, total: 1, of: 'of', alt: 'Founders' })).toBe('Founders');
    expect(headerText({ index: 0, total: 1, of: 'of', alt: '' })).toBe('');
    expect(headerText({ index: 9, total: 12, of: 'از', locale: 'fa', alt: '۱' })).toBe('۱۰ از ۱۲');
  });

  it('cuts the record title only where a separator follows it', () => {
    expect(imageTitle('Sarv Residence — plan 4', 'Sarv Residence')).toBe('plan 4');
    expect(imageTitle('Sarv Residence - site 1', 'Sarv Residence')).toBe('site 1');
    expect(imageTitle('Sarv Residence: north', 'Sarv Residence')).toBe('north');
    expect(imageTitle('Sarv Residence Garden', 'Sarv Residence')).toBe('Sarv Residence Garden');
    expect(imageTitle('Sarv Residence', 'Sarv Residence')).toBeNull();
    // Only a number is left once the title is cut: still no title.
    expect(imageTitle('Sarv Residence — 3', 'Sarv Residence')).toBeNull();
    expect(imageTitle('12', null)).toBeNull();
    expect(imageTitle('  ', null)).toBeNull();
  });
});

describe('the pointer while the viewer is open (prompt 22)', () => {
  const originalMatchMedia = window.matchMedia;
  afterEach(() => {
    window.matchMedia = originalMatchMedia;
  });

  it('hands back the native pointer on open and the custom cursor on close', async () => {
    // A fine pointer, no reduced motion: the custom cursor is live, as on a desktop.
    window.matchMedia = (query: string) =>
      ({
        ...originalMatchMedia(query),
        matches: query === '(pointer: fine)',
      }) as MediaQueryList;
    const user = userEvent.setup();
    render(
      <SiteMotion brand="Kavan" tagline="Studio">
        <LightboxGroup>
          <Photo src="/1.webp" alt="First" />
          <Photo src="/2.webp" alt="Second" />
        </LightboxGroup>
      </SiteMotion>,
    );
    const html = document.documentElement;
    expect(html).toHaveClass('has-cursor');

    await user.click(screen.getByRole('button', { name: 'First' }));
    await screen.findByRole('dialog');
    expect(html).not.toHaveClass('has-cursor');
    expect(document.getElementById('cursor')).not.toHaveClass('is-live');

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
    expect(html).toHaveClass('has-cursor');
  });

  it('does nothing where there is no custom cursor (the dashboard)', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
      </LightboxGroup>,
    );
    await openFirst();
    expect(document.documentElement).not.toHaveClass('has-cursor');
  });
});

/* The group's own handle, as `ProjectViewerEntry` holds it: `openFirst` is called with no
   click. `onGroup` hands the test the context value the first time it renders. */
function GroupHandle({ onGroup }: { onGroup: (group: LightboxContextValue) => void }) {
  const group = useLightboxGroup();
  if (group) onGroup(group);
  return null;
}

describe('openFirst (prompt 32)', () => {
  function renderWith(children: ReactNode) {
    let handle: LightboxContextValue | null = null;
    const utils = render(
      <LightboxGroup>
        <GroupHandle onGroup={group => (handle = group)} />
        {children}
      </LightboxGroup>,
    );
    return { ...utils, group: () => handle! };
  }

  it('opens on the FIRST registered picture in document order, not the first mounted', async () => {
    // The later picture in the page mounts first: the set is still ordered by the page.
    function Late() {
      const [shown, setShown] = useState(false);
      return (
        <>
          <section>{shown && <Photo src="/1.webp" alt="First" />}</section>
          <section>
            <Photo src="/2.webp" alt="Second" />
            <button type="button" onClick={() => setShown(true)}>
              mount first
            </button>
          </section>
        </>
      );
    }
    const user = userEvent.setup();
    const { group } = renderWith(<Late />);
    await user.click(screen.getByRole('button', { name: 'mount first' }));

    act(() => void group().openFirst());

    const dialog = await screen.findByRole('dialog');
    expect(dialog.querySelector('[aria-label="1 of 2"]')).not.toBeNull();
    expect(document.querySelector('.lbx-head')).toHaveTextContent('1 of 2 - First');
  });

  it('waits for a picture that has not registered yet, a frame at a time', async () => {
    function Deferred() {
      const [shown, setShown] = useState(false);
      return shown ? (
        <Photo src="/1.webp" alt="First" />
      ) : (
        <button type="button" onClick={() => setShown(true)}>
          mount
        </button>
      );
    }
    const user = userEvent.setup();
    const { group } = renderWith(<Deferred />);

    act(() => void group().openFirst());
    expect(screen.queryByRole('dialog')).toBeNull();

    await user.click(screen.getByRole('button', { name: 'mount' }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('gives up silently after a bounded number of frames', async () => {
    const frames = vi.spyOn(window, 'requestAnimationFrame');
    const { group } = renderWith(null);
    act(() => void group().openFirst());
    await new Promise(resolve => setTimeout(resolve, 400));
    expect(screen.queryByRole('dialog')).toBeNull();
    // Ten retries after the first attempt, and then nothing more is scheduled.
    expect(frames.mock.calls.length).toBeGreaterThan(0);
    expect(frames.mock.calls.length).toBeLessThanOrEqual(10);
    frames.mockRestore();
  });

  it('calls onClose exactly once, and a viewer a click opens has none', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const { group } = renderWith(
      <>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
      </>,
    );
    act(() => void group().openFirst({ onClose }));
    await screen.findByRole('dialog');

    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(1);

    // A viewer opened afterwards by a click has no onClose: closing it calls nothing.
    await user.click(screen.getByRole('button', { name: 'Second' }));
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes the viewer it opened, without onClose, when cancelled', async () => {
    const onClose = vi.fn();
    const { group } = renderWith(<Photo src="/1.webp" alt="First" />);
    let cancel = () => {};
    act(() => {
      cancel = group().openFirst({ onClose });
    });
    await screen.findByRole('dialog');

    act(() => cancel());
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('leaves a viewer a click opened alone when an earlier openFirst is cancelled', async () => {
    const user = userEvent.setup();
    const { group } = renderWith(<Photo src="/1.webp" alt="First" />);
    let cancel = () => {};
    act(() => {
      cancel = group().openFirst();
    });
    await screen.findByRole('dialog');
    await user.click(screen.getByRole('button', { name: 'Close' }));
    await waitForElementToBeRemoved(() => screen.queryByRole('dialog'));

    await user.click(screen.getByRole('button', { name: 'First' }));
    await screen.findByRole('dialog');
    act(() => cancel());
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});

describe('the sidebar back link (prompt 33)', () => {
  /** Whether the press was cancelled, read after React's handler; then jsdom is kept home. */
  function watchClicks() {
    const seen: boolean[] = [];
    const listener = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('a')) return;
      seen.push(event.defaultPrevented);
      event.preventDefault();
    };
    document.addEventListener('click', listener);
    return { seen, stop: () => document.removeEventListener('click', listener) };
  }

  it('starts the panel, as the page back link, in both views', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
        <Aside />
      </LightboxGroup>,
    );
    const { user, dialog } = await openFirst();
    const panel = dialog.querySelector('.lbx-aside')!;
    const first = panel.firstElementChild!;
    expect(first).toHaveClass('detail__back');
    expect(first).toHaveAttribute('href', '/en/projects');
    expect(first).toHaveTextContent(/^All projects$/);
    // Above the title, as on the page.
    expect(first.nextElementSibling).toHaveClass('lbx-aside__title');

    await user.click(within(dialog).getByRole('button', { name: 'All photographs' }));
    const grid = dialog.querySelector('.lbx-aside')!;
    expect(grid.firstElementChild).toHaveClass('detail__back');
    expect(grid.firstElementChild?.nextElementSibling).toHaveClass('lbx-grid');
  });

  it('closes a click-opened viewer and lets the link navigate', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { user, dialog } = await openFirst();
    const clicks = watchClicks();
    await user.click(within(dialog).getByRole('link', { name: 'All projects' }));
    clicks.stop();
    expect(clicks.seen).toEqual([false]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('with an onClose, cancels the navigation and runs onClose once', async () => {
    let group: LightboxContextValue | null = null;
    const onClose = vi.fn();
    render(
      <LightboxGroup>
        <GroupHandle onGroup={value => (group = value)} />
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    act(() => void group!.openFirst({ onClose }));
    const dialog = await screen.findByRole('dialog');

    const user = userEvent.setup();
    const clicks = watchClicks();
    await user.click(within(dialog).getByRole('link', { name: 'All projects' }));
    clicks.stop();
    expect(clicks.seen).toEqual([true]);
    expect(onClose).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });
});

describe('the rail switches (prompt 33)', () => {
  const SWITCHES = {
    theme: { label: 'Theme', toLight: 'Switch to light', toDark: 'Switch to dark' },
    languages: { current: 'en' as const, names: { en: 'English', fa: 'فارسی' } },
  };

  it('holds Details, All photographs, a rule, then the theme and language switches', async () => {
    render(
      <LightboxGroup sideLabels={SWITCHES}>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
        <Aside />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    const rail = dialog.querySelector('.lbx-rail')!;
    const order = [...rail.children].map(child =>
      child.classList.contains('lbx-rail__rule')
        ? 'rule'
        : (child.querySelector('button, a') ?? child).getAttribute('aria-label'),
    );
    // The theme button is named by the theme it goes TO; with none stored, jsdom's is dark.
    expect(order).toEqual(['Details', 'All photographs', 'rule', 'Switch to light', 'فارسی']);
    // The same link the masthead's switch is: the same record, under the other prefix.
    expect(within(dialog).getByRole('link', { name: 'فارسی' })).toHaveAttribute(
      'href',
      '/fa/projects/adib-apartment',
    );
    expect(await axe(dialog)).toHaveNoViolations();
  });

  it('flips the theme with the viewer open', async () => {
    render(
      <LightboxGroup sideLabels={SWITCHES}>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { user, dialog } = await openFirst();
    document.documentElement.dataset.theme = 'dark';
    await user.click(within(dialog).getByRole('button', { name: 'Switch to light' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    // Re-coloured in place: the same dialog, still open, its switch now naming dark.
    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(
      await within(dialog).findByRole('button', { name: 'Switch to dark' }),
    ).toBeInTheDocument();
    delete document.documentElement.dataset.theme;
    localStorage.clear();
  });

  it('renders no switches when the caller passes no words for them', async () => {
    render(
      <LightboxGroup>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    expect(dialog.querySelector('.lbx-rail__rule, .lbx-rail__switch')).toBeNull();
    expect(dialog.querySelectorAll('.lbx-rail button')).toHaveLength(2);
  });
});

describe('the rail switches are plain (prompt 37)', () => {
  const SWITCHES = {
    theme: { label: 'Theme', toLight: 'Switch to light', toDark: 'Switch to dark' },
    languages: { current: 'en' as const, names: { en: 'English', fa: 'فارسی' } },
  };

  it('draws both like the rail icons: no background, border or radius; the focus ring kept', async () => {
    render(
      <LightboxGroup sideLabels={SWITCHES}>
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    const { dialog } = await openFirst();
    const switches = [...dialog.querySelectorAll('.lbx-rail__switch')];
    expect(switches).toHaveLength(2);
    for (const box of switches) {
      expect(box).not.toHaveClass('bg-s-3', 'border', 'border-rule', 'rounded-control');
      expect(box).not.toHaveClass('hover:border-a-1', 'hover:text-a-1');
      expect(box).toHaveClass('text-t-lo', 'hover:text-t-hi');
      expect(box.querySelector('button, a')).toHaveClass('focus-visible:outline-a-1');
    }
  });
});

describe('the sidebar logo (prompt 37)', () => {
  const BRAND = { name: 'Moslehi Fard', label: 'Moslehi Fard — Home', href: '/en' };

  /** Whether the press was cancelled, read after React's handler; then jsdom is kept home. */
  function watchClicks() {
    const seen: boolean[] = [];
    const listener = (event: MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest('a')) return;
      seen.push(event.defaultPrevented);
      event.preventDefault();
    };
    document.addEventListener('click', listener);
    return { seen, stop: () => document.removeEventListener('click', listener) };
  }

  function renderSet(brand: typeof BRAND | null = BRAND) {
    return render(
      <LightboxGroup sideLabels={brand ? { brand } : undefined}>
        <Photo src="/1.webp" alt="First" />
        <Photo src="/2.webp" alt="Second" />
        <Aside />
      </LightboxGroup>,
    );
  }

  it('links home with the brand words, above the panel and outside it', async () => {
    renderSet();
    const { dialog } = await openFirst();
    const logo = within(dialog).getByRole('link', { name: BRAND.label });
    expect(logo).toHaveAttribute('href', '/en');
    expect(logo).toHaveTextContent(/^Moslehi Fard$/);
    expect(logo.closest('.lbx-brand')).not.toBeNull();
    expect(logo.closest('.lbx-aside')).toBeNull();
    // The masthead's tile in both inks, never its id or class.
    expect(logo.querySelectorAll('.wordmark__logo')).toHaveLength(2);
    expect(logo).not.toHaveAttribute('id');
    expect(logo).not.toHaveClass('wordmark');
    // The brand row comes first in the column, the panel after it.
    expect(logo.closest('.lbx-brand')?.nextElementSibling).toHaveClass('lbx-aside');
  });

  it('is the same node after switching to the grid and back', async () => {
    renderSet();
    const { user, dialog } = await openFirst();
    const logo = within(dialog).getByRole('link', { name: BRAND.label });
    const panel = dialog.querySelector('.lbx-aside');
    await user.click(within(dialog).getByRole('button', { name: 'All photographs' }));
    // The panel is remounted (it is keyed on the view); the logo is not.
    expect(dialog.querySelector('.lbx-aside')).not.toBe(panel);
    expect(within(dialog).getByRole('link', { name: BRAND.label })).toBe(logo);
    await user.click(within(dialog).getByRole('button', { name: 'Details' }));
    expect(within(dialog).getByRole('link', { name: BRAND.label })).toBe(logo);
  });

  it('closes the viewer and lets the link navigate', async () => {
    renderSet();
    const { user, dialog } = await openFirst();
    const clicks = watchClicks();
    await user.click(within(dialog).getByRole('link', { name: BRAND.label }));
    clicks.stop();
    expect(clicks.seen).toEqual([false]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('with an onClose, still navigates home and does NOT run onClose', async () => {
    let group: LightboxContextValue | null = null;
    const onClose = vi.fn();
    render(
      <LightboxGroup sideLabels={{ brand: BRAND }}>
        <GroupHandle onGroup={value => (group = value)} />
        <Photo src="/1.webp" alt="First" />
        <Aside />
      </LightboxGroup>,
    );
    act(() => void group!.openFirst({ onClose }));
    const dialog = await screen.findByRole('dialog');

    const user = userEvent.setup();
    const clicks = watchClicks();
    await user.click(within(dialog).getByRole('link', { name: BRAND.label }));
    clicks.stop();
    expect(clicks.seen).toEqual([false]);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onClose).not.toHaveBeenCalled();
  });

  it('leaves a modified click alone: the viewer stays open', async () => {
    renderSet();
    const { user, dialog } = await openFirst();
    const clicks = watchClicks();
    await user.keyboard('{Control>}');
    await user.click(within(dialog).getByRole('link', { name: BRAND.label }));
    await user.keyboard('{/Control}');
    clicks.stop();
    expect(clicks.seen).toEqual([false]);
    expect(screen.getByRole('dialog')).toBe(dialog);
  });

  it('renders no logo without brand words', async () => {
    renderSet(null);
    const { dialog } = await openFirst();
    expect(dialog.querySelector('.lbx-brand')).toBeNull();
    expect(within(dialog).queryByRole('link', { name: BRAND.label })).toBeNull();
  });
});

/*
  Prompt 38: the site's viewer sits in the page's frame, and its top band is the page's
  `--head-h` — through `--lbx-head-site`, which only `route.css` (the site's stylesheet) sets.
  The dashboard loads `globals.css` alone, so its band must still resolve to `--sp-8`.
*/
describe('the viewer’s band (prompt 38)', async () => {
  const { lightboxStyles } = await import('../../variants/lightbox');
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const read = (path: string) =>
    readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

  /** `var(--a, fallback)` resolved against the custom properties a stylesheet set. */
  const resolve = (value: string, set: ReadonlyMap<string, string>): string => {
    const match = /^var\((--[\w-]+),\s*(.+)\)$/.exec(value.trim());
    if (!match) return value.trim();
    return set.get(match[1]!) ?? resolve(match[2]!, set);
  };

  const head = (lightboxStyles.root as Record<string, string>)['--lbx-head']!;

  it('reads the site override first and falls back to --sp-8', () => {
    expect(head).toBe('var(--lbx-head-site, var(--sp-8))');
  });

  it('resolves to --sp-8 where nothing sets the override (the dashboard)', () => {
    // The dashboard's only stylesheet: no `--lbx-head-site` anywhere in it.
    expect(read('../../../../app/globals.css')).not.toContain('--lbx-head-site');
    expect(resolve(head, new Map())).toBe('var(--sp-8)');
  });

  it('resolves to the page head on the site, where route.css sets it on the root', () => {
    const route = read('../../../styles/route.css');
    expect(route).toMatch(/\.yarl__root \{\s*--lbx-head-site: var\(--head-h\);/);
    expect(resolve(head, new Map([['--lbx-head-site', 'var(--head-h)']]))).toBe('var(--head-h)');
  });
});
