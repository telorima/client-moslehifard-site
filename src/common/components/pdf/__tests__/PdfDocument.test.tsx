/**
 * `PdfDocument` (prompt 31): the arrows over the page, the reload, the error frame's way back.
 *
 * pdf.js needs a Web Worker and a canvas that jsdom does not provide, so react-pdf is a stub:
 * `Document` "loads" on mount — it reports `numPages`, or fails when told to — and counts its
 * mounts, which is how a reload is seen to remount it; `Page` prints its page number. The
 * stage is given a width (jsdom lays nothing out), and `ResizeObserver` reports it at once.
 */
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect, useState, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PdfViewerProps } from '../PdfViewer';

const pdf = vi.hoisted(() => ({ numPages: 3, fail: false, mounts: 0 }));

vi.mock('react-pdf/dist/Page/TextLayer.css', () => ({}));
vi.mock('react-pdf/dist/Page/AnnotationLayer.css', () => ({}));
vi.mock('react-pdf', () => ({
  pdfjs: { GlobalWorkerOptions: {} },
  Document: ({
    children,
    loading,
    error,
    onLoadSuccess,
    onLoadError,
  }: {
    children: ReactNode;
    loading: ReactNode;
    error: ReactNode;
    onLoadSuccess: (document: { numPages: number }) => void;
    onLoadError: (error: Error) => void;
  }) => {
    const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading');
    useEffect(() => {
      pdf.mounts += 1;
      if (pdf.fail) {
        setStatus('error');
        onLoadError(new Error('unreadable'));
      } else {
        setStatus('ok');
        onLoadSuccess({ numPages: pdf.numPages });
      }
      // Once per mount, as react-pdf loads once per `file`.
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return (
      <div data-testid="document">
        {status === 'ok' ? children : status === 'error' ? error : loading}
      </div>
    );
  },
  Page: ({ pageNumber }: { pageNumber: number }) => (
    <div data-testid="page">{`page ${pageNumber}`}</div>
  ),
}));

const { default: PdfDocument } = await import('../PdfDocument');

const LABELS: PdfViewerProps['labels'] = {
  loading: 'Loading PDF…',
  error: 'The PDF could not be shown.',
  previous: 'Previous page',
  next: 'Next page',
  page: '{page} / {total}',
  download: 'Download PDF',
  reload: 'Reload PDF',
};

function renderViewer(locale: 'en' | 'fa' = 'en') {
  return render(
    <PdfDocument
      src="/api/media/2026/09/0123456789abcdef0123456789abcdef.pdf"
      title="Brass Handle"
      labels={LABELS}
      locale={locale}
      fileName="brass-handle.pdf"
    />,
  );
}

const previous = () => screen.getByRole('button', { name: 'Previous page' });
const next = () => screen.getByRole('button', { name: 'Next page' });
const shownPage = () => screen.getByTestId('page').textContent;

beforeEach(() => {
  pdf.numPages = 3;
  pdf.fail = false;
  pdf.mounts = 0;
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(600);
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private readonly callback: () => void) {}
      observe() {
        this.callback();
      }
      disconnect() {}
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('PdfDocument — the arrows over the page', () => {
  it('has no previous / next TEXT buttons, and two arrows over the page instead', () => {
    const { container } = renderViewer();
    expect(screen.queryByText('Previous page')).toBeNull();
    expect(screen.queryByText('Next page')).toBeNull();

    const arrows = container.querySelector('.pdfv__page .pdfv__arrows') as HTMLElement;
    expect(
      within(arrows)
        .getAllByRole('button')
        .map(b => b.getAttribute('aria-label')),
    ).toEqual(['Previous page', 'Next page']);
    // The bar is the counter, the reload and the download — nothing else.
    const bar = container.querySelector('.pdfv__bar') as HTMLElement;
    expect(
      within(bar)
        .getAllByRole('button')
        .map(b => b.getAttribute('aria-label')),
    ).toEqual(['Reload PDF']);
    expect(within(bar).getByRole('link', { name: 'Download PDF' })).toBeInTheDocument();
    expect(bar).toHaveTextContent('1 / 3');
  });

  it('shows no arrows for a ONE-page PDF — there is nowhere to turn', () => {
    pdf.numPages = 1;
    const { container } = renderViewer();
    expect(container.querySelector('.pdfv__arrows')).toBeNull();
    expect(container.querySelector('.pdfv__count')).toHaveTextContent('1 / 1');
  });

  it('disables each arrow at its end, and turns the page', async () => {
    const user = userEvent.setup();
    renderViewer();
    expect(previous()).toBeDisabled();
    expect(next()).toBeEnabled();

    await user.click(next());
    expect(shownPage()).toBe('page 2');
    expect(previous()).toBeEnabled();

    await user.click(next());
    expect(shownPage()).toBe('page 3');
    expect(next()).toBeDisabled();
  });

  it('hands the focus to the other arrow when the focused one reaches its end', async () => {
    const user = userEvent.setup();
    renderViewer();
    await user.click(next());
    await user.click(next());
    expect(next()).toBeDisabled();
    expect(previous()).toHaveFocus();

    await user.click(previous());
    await user.click(previous());
    expect(previous()).toBeDisabled();
    expect(next()).toHaveFocus();
  });

  it('follows the document on /fa: previous first in an RTL box, ArrowLeft turns forward', async () => {
    const user = userEvent.setup();
    const { container } = renderViewer('fa');
    const arrows = container.querySelector('.pdfv__arrows') as HTMLElement;
    expect(arrows).toHaveAttribute('dir', 'rtl');
    // The stage stays LTR: the page is never mirrored.
    expect(container.querySelector('.pdfv__stage')).toHaveAttribute('dir', 'ltr');
    expect(arrows.firstElementChild).toBe(previous());

    screen.getByRole('group', { name: 'Brass Handle' }).focus();
    await user.keyboard('{ArrowLeft}');
    expect(shownPage()).toBe('page 2');
    await user.keyboard('{ArrowRight}');
    expect(shownPage()).toBe('page 1');
    // Persian digits in the counter.
    expect(container.querySelector('.pdfv__count')).toHaveTextContent('۱ / ۳');
  });
});

describe('PdfDocument — reload', () => {
  it('remounts the Document, and keeps the page', async () => {
    const user = userEvent.setup();
    renderViewer();
    await user.click(next());
    expect(pdf.mounts).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Reload PDF' }));
    expect(pdf.mounts).toBe(2);
    expect(shownPage()).toBe('page 2');
  });

  it('clamps the kept page to the new page count', async () => {
    const user = userEvent.setup();
    renderViewer();
    await user.click(next());
    await user.click(next());
    pdf.numPages = 2;
    await user.click(screen.getByRole('button', { name: 'Reload PDF' }));
    expect(shownPage()).toBe('page 2');
    expect(next()).toBeDisabled();
  });

  it('shows the error frame with the reload — no arrows — and recovers through it', async () => {
    const user = userEvent.setup();
    pdf.fail = true;
    const { container } = renderViewer();

    const frame = container.querySelector('.pdfv__frame') as HTMLElement;
    expect(frame).toHaveTextContent('The PDF could not be shown.');
    expect(container.querySelector('.pdfv__arrows')).toBeNull();
    // One reload, on the frame; the download link stays in the bar.
    expect(screen.getAllByRole('button', { name: 'Reload PDF' })).toHaveLength(1);
    expect(within(frame).getByRole('button', { name: 'Reload PDF' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Download PDF' })).toBeInTheDocument();

    pdf.fail = false;
    await user.click(within(frame).getByRole('button', { name: 'Reload PDF' }));
    await act(async () => {});
    expect(pdf.mounts).toBe(2);
    expect(container.querySelector('.pdfv__frame')).toBeNull();
    expect(next()).toBeEnabled();
  });
});
