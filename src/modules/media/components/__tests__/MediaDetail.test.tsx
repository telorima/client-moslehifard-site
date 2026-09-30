/**
 * The media entry page's ORDER and its FACTS (prompt 19): eyebrow, title, the excerpt
 * quote, the note, the three head plates, the facts table, the related project, then the
 * band. Nothing is removed; the eyebrow and the quote stay directly under the title.
 */
import { render, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getIntl } from '@/common/i18n';
import type { LocaleImage } from '@/common/schemas/image';
import type { Media } from '@/common/schemas/media';
import type { Project } from '@/common/schemas/project';
import { MEDIA_SECTION_KEYS } from '@/common/schemas/detail-layout';
import { MediaDetail } from '../MediaDetail';
import { MediaFacts } from '../MediaFacts';

/**
 * The player is mocked (prompt 26): media-chrome registers custom elements that jsdom does
 * not need to run, and what these tests assert is the PAGE — which videos, in which order,
 * with which caption — not the library's controls. The stub carries its props as data.
 */
vi.mock('@/common/components/video', () => ({
  VideoPlayer: ({ src, poster, label }: { src: string; poster: string | null; label: string }) => (
    <div data-testid="player" data-src={src} data-poster={poster ?? ''} aria-label={label} />
  ),
}));

function photo(n: number): LocaleImage {
  return { path: `2026/09/m${n}.webp`, alt: `Photograph ${n}`, width: 1200, height: 900 };
}

const entry: Media = {
  id: 1,
  slug: 'domus-2024',
  filters: { type: ['Publication'], year: ['2024'] },
  projectSlug: null,
  sortOrder: 0,
  title: 'A House on a Slope',
  blurb: 'A review.',
  excerpt: 'The house steps down the hill.',
  context: 'Our note on the piece.',
  cover: photo(0),
  gallery: [photo(1), photo(2), photo(3)],
  filterFacts: [
    { key: 'type', label: 'Kind', kind: 'single', values: ['Publication'] },
    { key: 'year', label: 'Year', kind: 'year', values: ['2024'] },
  ],
  // Migration 0008 moved the outlet and the author into these rows, first.
  credits: [
    { label: 'Outlet', value: 'Domus' },
    { label: 'Author', value: 'A. Critic' },
  ],
  videos: [],
  layout: 'vertical',
  sectionOrder: [...MEDIA_SECTION_KEYS],
  showCover: true,
};

function precedes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/** The one content column under the header (prompt 31): every section is its child. */
function body(article: Element): Element {
  const column = article.querySelector(':scope > .detail__body');
  if (!column) throw new Error('no .detail__body');
  return column;
}

describe('MediaFacts', () => {
  it('prints the FILTER rows in axis order, then the FACT rows, and nothing else', () => {
    const withCredits: Media = {
      ...entry,
      credits: [...entry.credits, { label: 'Photographer', value: 'Parham Taghioff' }],
    };
    const { container } = render(<MediaFacts entry={withCredits} dictionary={getIntl('en')} />);
    const keys = [...container.querySelectorAll('.spec__k')].map(k => k.textContent);
    expect(keys).toEqual(['Kind', 'Year', 'Outlet', 'Author', 'Photographer']);
  });

  it('has no author row of its own — an award simply carries no Author fact row', () => {
    const award: Media = { ...entry, credits: [{ label: 'Outlet', value: 'Domus' }] };
    const { container } = render(<MediaFacts entry={award} dictionary={getIntl('en')} />);
    expect(container.querySelectorAll('.spec__row')).toHaveLength(3);
  });
});

describe('MediaDetail', () => {
  it('reads eyebrow, title, quote, note, three plates, the facts, then the band', () => {
    const { container } = render(
      <MediaDetail entry={entry} project={null} dictionary={getIntl('en')} />,
    );
    const article = container.querySelector('article.detail') as HTMLElement;
    const eyebrow = article.querySelector('.detail__eyebrow')!;
    const title = within(article).getByRole('heading', { level: 1 });
    const quote = article.querySelector('blockquote.quote')!;
    const note = body(article).querySelector(':scope > .detail__note')!;
    const plates = [...article.querySelectorAll('.detail__plate')];
    const spec = body(article).querySelector(':scope > .spec')!;
    const band = article.querySelector('.gband__wrap')!;

    expect(plates).toHaveLength(3);
    expect(precedes(eyebrow, title)).toBe(true);
    expect(precedes(title, quote)).toBe(true);
    expect(precedes(quote, note)).toBe(true);
    expect(precedes(note, plates[0]!)).toBe(true);
    expect(precedes(plates[2]!, spec)).toBe(true);
    expect(precedes(spec, band)).toBe(true);
    expect(note).toHaveTextContent(entry.context);
    expect(article.querySelector('.detail__cols')).toBeNull();
  });

  it('reads the eyebrow’s kind and year from the filters (prompt 24)', () => {
    const { container } = render(
      <MediaDetail entry={entry} project={null} dictionary={getIntl('en')} />,
    );
    expect(container.querySelector('.detail__eyebrow')).toHaveTextContent('Publication · 2024');
  });
});

describe('MediaDetail — videos (prompt 26)', () => {
  const videos = [
    { src: '/api/media/2026/09/a.mp4', poster: '/api/media/2026/09/p.jpg', caption: 'The lecture' },
    { src: '/api/media/2026/09/b.webm', poster: null, caption: '' },
  ];

  it('renders no Videos section, and no heading, when the entry has none', () => {
    const { container, queryByTestId } = render(
      <MediaDetail entry={entry} project={null} dictionary={getIntl('en')} />,
    );
    expect(container.querySelector('.detail__videos')).toBeNull();
    expect(queryByTestId('player')).toBeNull();
    expect(container).not.toHaveTextContent('Videos');
  });

  it('renders one player per video, in order, each caption under its own video', () => {
    const { container, getAllByTestId } = render(
      <MediaDetail entry={{ ...entry, videos }} project={null} dictionary={getIntl('en')} />,
    );
    const players = getAllByTestId('player');
    expect(players.map(player => player.dataset.src)).toEqual(videos.map(video => video.src));
    expect(players[0]!.dataset.poster).toBe(videos[0]!.poster);

    const figures = [...container.querySelectorAll('.vlist__figure')];
    expect(figures).toHaveLength(2);
    expect(figures[0]!.querySelector('figcaption')).toHaveTextContent('The lecture');
    // No caption in this language: no empty figcaption either.
    expect(figures[1]!.querySelector('figcaption')).toBeNull();
    // Named by its caption, or by the title and its position when it has none.
    expect(players[0]).toHaveAccessibleName('The lecture');
    expect(players[1]).toHaveAccessibleName('A House on a Slope · 2');
  });

  it('sits after the note and before the head plates (D1), under its own heading', () => {
    const { container } = render(
      <MediaDetail entry={{ ...entry, videos }} project={null} dictionary={getIntl('en')} />,
    );
    const article = container.querySelector('article.detail') as HTMLElement;
    const note = body(article).querySelector(':scope > .detail__note')!;
    const section = body(article).querySelector(':scope > .detail__videos')!;
    const firstPlate = article.querySelector('.detail__plate')!;

    expect(precedes(note, section)).toBe(true);
    expect(precedes(section, firstPlate)).toBe(true);
    expect(within(section as HTMLElement).getByRole('heading', { level: 2 })).toHaveTextContent(
      'Videos',
    );
  });

  it('heads the section in Persian on /fa, with the number in Persian digits', () => {
    const { container, getAllByTestId } = render(
      <MediaDetail
        entry={{
          ...entry,
          videos: [videos[1]!, videos[1]!].map((v, i) => ({ ...v, src: `${v.src}?${i}` })),
        }}
        project={null}
        dictionary={getIntl('fa')}
      />,
    );
    expect(container.querySelector('.detail__videos .sheet__h')).toHaveTextContent('ویدیوها');
    expect(getAllByTestId('player')[1]).toHaveAccessibleName('A House on a Slope · ۲');
  });
});

/**
 * THE LAYOUT (prompt 28): the quote stays in the header; the vertical page follows the
 * owner's order; the split puts the videos in their own column (sticky for ONE video only),
 * with the related project and the band after it; no videos, no split.
 */
describe('MediaDetail — layouts', () => {
  const video = { src: '/api/media/2026/09/a.mp4', poster: null, caption: '' };
  // Only what the related-project link reads.
  const project = {
    slug: 'qeytarieh-08',
    title: 'Qeytarieh 08',
    cover: null,
    filters: { type: ['Residential'], year: ['2020'] },
  } as unknown as Project;

  it('renders the vertical sections in a CUSTOM order — the videos first, then the facts', () => {
    const { container } = render(
      <MediaDetail
        entry={{
          ...entry,
          videos: [video],
          sectionOrder: ['videos', 'facts', 'note', 'photos', 'related', 'gallery'],
        }}
        project={project}
        dictionary={getIntl('en')}
      />,
    );
    const article = container.querySelector('article.detail')!;
    expect(article).toHaveClass('detail--media');
    const quote = article.querySelector(':scope > blockquote.quote')!;
    const videos = body(article).querySelector(':scope > .detail__videos')!;
    const spec = body(article).querySelector(':scope > .spec')!;
    const note = body(article).querySelector(':scope > .detail__note')!;
    const plates = body(article).querySelector(':scope > .detail__plates')!;
    const related = body(article).querySelector(':scope > .detail__related')!;
    expect(precedes(quote, videos)).toBe(true);
    expect(precedes(videos, spec)).toBe(true);
    expect(precedes(spec, note)).toBe(true);
    expect(precedes(note, plates)).toBe(true);
    expect(precedes(plates, related)).toBe(true);
  });

  it('renders the split: videos column first, plates-facts-note beside it, then related and band', () => {
    const { container } = render(
      <MediaDetail
        entry={{ ...entry, videos: [video], layout: 'split' }}
        project={project}
        dictionary={getIntl('en')}
      />,
    );
    const article = container.querySelector('article.detail')!;
    expect(article).toHaveClass('detail--media', 'detail--split');
    const split = body(article).querySelector(':scope > .detail__split')!;
    expect(split).toHaveClass('detail__split--sticky');
    const [media, bodyColumn] = [...split.children];
    expect(media).toHaveClass('detail__col--media');
    expect(media!.querySelector(':scope > .detail__videos')).not.toBeNull();
    expect(bodyColumn).toHaveClass('detail__col--body');
    expect([...bodyColumn!.children].map(child => child.className)).toEqual([
      'detail__plates',
      'spec',
      'detail__note',
    ]);
    // The quote is the header's, above the split; related, then the band, after it.
    expect(precedes(article.querySelector(':scope > blockquote.quote')!, split)).toBe(true);
    const related = body(article).querySelector(':scope > .detail__related')!;
    expect(precedes(split, related)).toBe(true);
    expect(precedes(related, article.querySelector('.gband__wrap')!)).toBe(true);
  });

  it('does not pin a column of SEVERAL videos — it would be taller than the screen', () => {
    const { container } = render(
      <MediaDetail
        entry={{ ...entry, videos: [video, { ...video, src: `${video.src}?2` }], layout: 'split' }}
        project={null}
        dictionary={getIntl('en')}
      />,
    );
    const split = container.querySelector('.detail__split')!;
    expect(split).not.toHaveClass('detail__split--sticky');
  });

  it('falls back to the vertical DEFAULT order when a split entry has no videos', () => {
    const { container } = render(
      <MediaDetail
        entry={{
          ...entry,
          layout: 'split',
          sectionOrder: ['facts', 'gallery', 'related', 'photos', 'videos', 'note'],
        }}
        project={null}
        dictionary={getIntl('en')}
      />,
    );
    const article = container.querySelector('article.detail')!;
    expect(article.querySelector('.detail__split')).toBeNull();
    const note = body(article).querySelector(':scope > .detail__note')!;
    const plates = body(article).querySelector(':scope > .detail__plates')!;
    const spec = body(article).querySelector(':scope > .spec')!;
    expect(precedes(note, plates)).toBe(true);
    expect(precedes(plates, spec)).toBe(true);
  });
});

/**
 * THE CONTENT COLUMN AND THE COVER SWITCH (prompt 31): everything under the header is in one
 * `.detail__body`; `showCover` off leaves the cover out of the plates, and with no gallery
 * either there is no photos section at all — not the placeholder.
 */
describe('MediaDetail — the content column and the cover switch', () => {
  const video = { src: '/api/media/2026/09/a.mp4', poster: null, caption: '' };
  // Only what the related-project link reads — see 'MediaDetail — layouts'.
  const project = {
    slug: 'qeytarieh-08',
    title: 'Qeytarieh 08',
    cover: null,
    filters: { type: ['Residential'], year: ['2020'] },
  } as unknown as Project;
  const header = ['detail__back', 'detail__eyebrow', 'detail__title', 'quote', 'detail__body'];

  it.each([
    ['vertical', entry],
    ['split', { ...entry, videos: [video], layout: 'split' as const }],
  ])('puts every section inside .detail__body (%s)', (_label, record) => {
    const { container } = render(
      <MediaDetail entry={record} project={project} dictionary={getIntl('en')} />,
    );
    const article = container.querySelector('article.detail')!;
    // The article holds the header and the column, nothing else.
    expect([...article.children].map(child => child.classList[0])).toEqual(header);
    const column = body(article);
    for (const selector of [
      '.detail__plates',
      '.spec',
      '.detail__note',
      '.detail__related',
      '.gband__wrap',
    ]) {
      expect(column.querySelector(selector)).not.toBeNull();
    }
  });

  it('leaves the cover out of the plates when showCover is off', () => {
    const { container } = render(
      <MediaDetail
        entry={{ ...entry, showCover: false }}
        project={null}
        dictionary={getIntl('en')}
      />,
    );
    const plates = [...container.querySelectorAll('.detail__plate img')];
    expect(plates).toHaveLength(3);
    expect(plates.map(img => img.getAttribute('alt'))).toEqual([
      'Photograph 1',
      'Photograph 2',
      'Photograph 3',
    ]);
    expect(container.innerHTML).not.toContain('m0.webp');
  });

  it('renders NO photos section and no placeholder with the cover off and no gallery', () => {
    const { container } = render(
      <MediaDetail
        entry={{ ...entry, showCover: false, gallery: [] }}
        project={null}
        dictionary={getIntl('en')}
      />,
    );
    expect(container.querySelector('.detail__plates')).toBeNull();
    expect(container.querySelector('.detail__plate')).toBeNull();
  });

  it('keeps the placeholder for an entry with no photographs whose cover switch is on', () => {
    const { container } = render(
      <MediaDetail
        entry={{ ...entry, cover: null, gallery: [] }}
        project={null}
        dictionary={getIntl('en')}
      />,
    );
    expect(container.querySelectorAll('.detail__plate')).toHaveLength(1);
  });

  it('keeps the videos heading in the accessibility tree in the split, visually hidden from lg', () => {
    const { container } = render(
      <MediaDetail
        entry={{ ...entry, videos: [video], layout: 'split' }}
        project={null}
        dictionary={getIntl('en')}
      />,
    );
    const heading = within(container).getByRole('heading', { name: 'Videos' });
    expect(heading).toHaveClass('sheet__h', 'lg:sr-only');
    expect(container.querySelector('.detail__videos')).toHaveAttribute(
      'aria-labelledby',
      heading.id,
    );
  });

  it('shows the videos heading in the vertical layout', () => {
    const { container } = render(
      <MediaDetail
        entry={{ ...entry, videos: [video] }}
        project={null}
        dictionary={getIntl('en')}
      />,
    );
    expect(within(container).getByRole('heading', { name: 'Videos' })).not.toHaveClass(
      'lg:sr-only',
    );
  });
});
