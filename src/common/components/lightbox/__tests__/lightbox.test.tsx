import { render, screen, waitForElementToBeRemoved, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { afterEach, describe, expect, it } from 'vitest';
import { LightboxAside } from '../LightboxAside';
import { LightboxGroup } from '../LightboxGroup';
import { LightboxTrigger } from '../LightboxTrigger';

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

  it('carries the strip, zoom, captions and counter, and ONLY zoom, fullscreen and close', async () => {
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

    // The toolbar is the owner's four buttons. Fullscreen is the fourth, and it hides where
    // the browser has no Fullscreen API, which includes jsdom; the browser pass covers it.
    const toolbar = [...dialog.querySelectorAll('.yarl__toolbar button')].map(button =>
      button.getAttribute('aria-label'),
    );
    expect(toolbar).toEqual(['Zoom in', 'Zoom out', 'Close']);

    // The caption is the picture's own alt, and the counter reads "1 / 3".
    expect(dialog.querySelector('.yarl__slide_current .yarl__slide_description')).toHaveTextContent(
      'First',
    );
    expect(dialog.querySelector('.yarl__counter')).toHaveTextContent(/1\s*\/\s*3/);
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
      expect(img.getAttribute('src')).toContain('w=1920');
    }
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
    // Nothing to move between: no strip of one, no "1 / 1", no slideshow. Zoom stays.
    expect(document.querySelector('.yarl__thumbnails_track')).toBeNull();
    expect(document.querySelector('.yarl__counter')).toBeNull();
    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument();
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
    const more = within(dialog).getByRole('button', { name: 'More' });
    const body = dialog.querySelector('.lbx-fold__body')!;
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(more).toHaveAttribute('aria-controls', body.id);

    await user.click(more);
    const less = within(dialog).getByRole('button', { name: 'Less' });
    expect(less).toHaveAttribute('aria-expanded', 'true');
    expect(body).toHaveAttribute('data-open');

    await user.click(less);
    expect(within(dialog).getByRole('button', { name: 'More' })).toBeInTheDocument();
    expect(body).not.toHaveAttribute('data-open');
    expect(await axe(dialog)).toHaveNoViolations();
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
    expect(dialog.querySelector('.yarl__counter')).toHaveTextContent(/3\s*of\s*3/);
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
