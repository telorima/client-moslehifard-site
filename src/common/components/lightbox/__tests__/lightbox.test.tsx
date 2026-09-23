import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { describe, expect, it } from 'vitest';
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
