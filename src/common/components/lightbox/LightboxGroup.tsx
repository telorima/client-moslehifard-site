// src/common/components/lightbox/LightboxGroup.tsx
'use client';
/**
 * One lightbox for every picture inside it, with previous and next across all of them.
 *
 * ═══ WHY A GROUP THAT TRIGGERS REGISTER WITH, AND NOT A `slides` PROP ═════════════
 * The pictures on a page are rendered by Server Components in several places at once — a
 * detail page's head plates and its gallery band, the studio's band and its founders — and
 * none of them knows about the others. A `slides` array would have to be assembled by the
 * page and threaded back down with an index per picture, which is exactly the "two copies of
 * one list" `HEAD_PLATE_COUNT` exists to prevent. Instead each `LightboxTrigger` registers
 * its own slide with the nearest group, and the group orders what it holds by DOCUMENT
 * ORDER at the moment one is opened. So "next" is always the next picture down the page,
 * however many components drew them, and a picture that unmounts leaves the set with it.
 *
 * The group is mounted once per surface, in the LAYOUT (the public site's and the
 * dashboard's), so a page gets it without asking and every image on that page is one set.
 *
 * ═══ THE SLIDES ARE SNAPSHOTTED ON OPEN ══════════════════════════════════════════
 * The registry is a ref, not state: registering is not a render-worthy event, and a page of
 * twenty photographs would otherwise re-render the group twenty times on mount. What the
 * lightbox shows is copied into state when it opens, so a picture mounting or leaving while
 * it is open cannot move the slide under the reader.
 *
 * ═══ ESCAPE ══════════════════════════════════════════════════════════════════════
 * The library closes on Escape and stops the event there, so `SectionEscape`'s
 * `window`-level handler — which would otherwise ALSO navigate back out of the section —
 * never sees it. One press closes the picture; a second leaves the section. Zoom does not
 * change that: a zoomed picture still closes on the first Escape.
 *
 * ═══ THE PLUGINS, AND THE TOOLBAR THE OWNER ASKED FOR ══════════════════════════════
 * ~~The toolbar holds exactly four buttons: zoom in, zoom out, fullscreen, close.~~ SINCE
 * PROMPT 33 IT HOLDS TWO: fullscreen and close — and at ≥80rem with a sidebar, fullscreen
 * alone. The owner's third request took the two magnifier buttons off; zooming itself stays
 * (the wheel, pinch and double tap), so the Zoom plugin is still loaded and only its buttons
 * are not rendered (`render.buttonZoom` → `null`). Close is rendered here (`render.buttonClose`,
 * `LightboxCloseButton`) as the library's own button carrying `lbx-close`, which `route.css`
 * hides where the sidebar is shown: there the sidebar's back link, Escape and a backdrop click
 * all close the viewer. Below 80rem, and on every viewer with no sidebar, the X stays — on a
 * phone there is no Escape key and little backdrop to tap.
 *
 * The owner's first request asked for every feature the library has, and the second cut the
 * toolbar back, so download, share and slideshow are gone. So is the thumbnail TOGGLE, but
 * not the strip: it is not a button, and it was the first thing asked for.
 *  - Zoom: the wheel, pinch and double tap. No buttons since prompt 33.
 *  - Thumbnails: the strip under the picture, no toggle.
 *  - Fullscreen: its button hides itself where the browser has no Fullscreen API.
 * `Inline` and `Video` were never here: one replaces the modal with an in-page carousel,
 * the other renders video slides, and there are none.
 *
 * COUNTER AND CAPTIONS WERE DROPPED IN PROMPT 22. The owner asked for nothing to sit over the
 * photograph: the counter was absolute over its top corner, and the captions a scrim over
 * its bottom holding the `alt`. Both are now the text of the header row (`LightboxHeader`),
 * a band of its own above the photograph, which the toolbar moved into.
 *
 * With ONE picture the set has no sequence, so the strip is left out and the header has no
 * counter, rather than a strip of one and "1 of 1".
 *
 * ═══ THE SIDEBAR AT ≥1280px (prompt 19) ═══════════════════════════════════════════
 * A project, design or media detail page registers its title, facts and description with
 * `LightboxAside`, and while one is registered the viewer shows them at the inline start,
 * beside the photograph, from 80rem up (`LightboxSide`). Everywhere else nothing registers,
 * `LightboxSide` renders nothing, the root carries no `lbx--aside` class, and the viewer is
 * byte for byte what it was.
 *
 * The sidebar has two views, held here: the record's details, and a grid of every
 * photograph in the set (`LightboxGrid`). It is back on details every time the viewer
 * opens. Pressing a cell moves the carousel, so THE INDEX IS CONTROLLED: `on.view` keeps
 * `view.index` current as the reader swipes, clicks or keys through, and the grid sets it.
 * The library reads `index` again whenever it changes and jumps there (its state provider
 * dispatches an `update` when the prop differs from what it last saw; an `index` equal to
 * the slide already shown is a no-op), so no controller ref is needed, `finite: false`
 * included.
 *
 * ═══ SLIDES ARE BUILT ON OPEN, FROM OPTIMIZER URLS ════════════════════════════════
 * See `slides.ts`: handing the carousel the original uploads (up to 9449 px wide) is what
 * made fast swiping crash a phone. `open` builds each slide at the moment of the click,
 * when the page copy of every picture above the fold has loaded and can report its shape.
 *
 * ═══ OPENING WITHOUT A CLICK: `openFirst` (prompt 32) ═════════════════════════════
 * From 80rem a project page is never shown: `ProjectViewerEntry` (modules/projects) opens
 * the viewer on its first photograph as the page mounts, and closing it leaves the page.
 * `openFirst` is that call. It opens the set on the first CONNECTED entry in document order —
 * the same filter and sort as `open` — and, because the page's triggers register in their
 * own passive effects (later than the caller's layout effect), it retries once a frame, up
 * to `OPEN_FIRST_FRAMES` times, before giving up silently.
 *
 * `onClose` is kept in a ref and called ONCE, from `close`, after the view is cleared, then
 * forgotten. `open` (a photograph clicked) clears it, so a viewer opened by a click never
 * navigates anywhere when it closes. `openFirst` returns a CANCEL: it stops the retries and,
 * if the viewer it opened is still the one showing, closes it WITHOUT calling `onClose`.
 * The entry calls it when its page is hidden by Activity (browser Back while the viewer is
 * open), so the viewer does not stay open over the page Back went to.
 *
 * ═══ THE NATIVE POINTER WHILE OPEN (prompt 22) ════════════════════════════════════
 * While the viewer is open the custom cursor is SUSPENDED (`useSuspendCursor`): the page
 * gets the native pointer back and the cursor's frame loop stops, until it closes. The
 * Fullscreen plugin puts only its own element in fullscreen, and `#cursor` is outside it,
 * so under `html.has-cursor` (native pointer hidden) a fullscreen viewer had no pointer at
 * all. The dashboard has no custom cursor; there it is a no-op.
 */
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/thumbnails.css';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactNode,
  use,
} from 'react';
import Lightbox, {
  CloseIcon,
  IconButton,
  useController,
  type Labels,
  type Plugin,
  type SlideImage,
} from 'yet-another-react-lightbox';
import Fullscreen from 'yet-another-react-lightbox/plugins/fullscreen';
import Thumbnails from 'yet-another-react-lightbox/plugins/thumbnails';
import Zoom from 'yet-another-react-lightbox/plugins/zoom';
import { useSuspendCursor } from '../layout/SiteMotion';
import { lightboxStyles, lightboxThumbnails } from '../variants/lightbox';
import { LightboxHeader } from './LightboxHeader';
import { LightboxSide } from './LightboxSide';
import {
  LightboxSideContext,
  type AsideEntry,
  type LightboxSideValue,
  type SideLabels,
  type SideSwitchLabels,
  type SideView,
} from './side-context';
import { buildSlide } from './slides';

/**
 * The plugins, LAST FIRST: each plugin puts its toolbar button in front of the ones already
 * there, so this array reads right to left in the toolbar. Measured order: fullscreen, close
 * (Zoom's two buttons are not rendered since prompt 33; it is last so its keys and gestures
 * still wrap the carousel as before).
 */
const PLUGINS: Plugin[] = [Thumbnails, Fullscreen, Zoom];
/** Only means something when there is more than one picture to move between. */
const SEQUENCE_PLUGINS = new Set<Plugin>([Thumbnails]);
const SINGLE_PLUGINS = PLUGINS.filter(plugin => !SEQUENCE_PLUGINS.has(plugin));

/** What `<Lightbox>` ACCEPTS: its settings are partial there, and complete on `LightboxProps`. */
type LightboxOptions = ComponentProps<typeof Lightbox>;

/*
  The option objects are module constants, so a re-render of the layout above (the group
  lives in it) hands the open lightbox the same objects, not new ones it has to diff.
*/
/**
 * Up to 2× the largest copy's own pixels, and the plain mouse wheel zooms: with the default
 * `scrollToZoom: false` a wheel does nothing inside the overlay, which reads as broken.
 *
 * The largest copy is 2048 wide since prompt 22 (`slides.ts`), so the zoomed photograph is
 * at most 4096 px wide: a quarter of the pixels the 3840 copy at 2× allowed (7680 wide,
 * about 5.5× a 1400 px slide), still sharper than a screen needs, and past 2048 the copy is
 * upscaled, not swapped for a bigger one (decision ii).
 */
const ZOOM: LightboxOptions['zoom'] = { maxZoomPixelRatio: 2, scrollToZoom: true };
const CONTROLLER: LightboxOptions['controller'] = { closeOnBackdropClick: true };
/** One picture has no previous and no next: no arrows, and no swipe that wraps around. */
const SINGLE_CAROUSEL: LightboxOptions['carousel'] = { finite: true };
const SEQUENCE_CAROUSEL: LightboxOptions['carousel'] = { finite: false };
/**
 * The toolbar's close button (prompt 33): the library's own — its icon, its translated
 * "Close", its controller — with a class `route.css` hides where the sidebar is shown.
 * A component, so `useController` runs inside the lightbox that renders it.
 */
function LightboxCloseButton() {
  const { close } = useController();
  return <IconButton label="Close" icon={CloseIcon} onClick={close} className="lbx-close" />;
}
const renderClose = () => <LightboxCloseButton key="close" />;
/** No zoom buttons (prompt 33); the Zoom plugin keeps the wheel, pinch and double tap. */
const renderNoZoom = () => null;
/**
 * The header row and the sidebar, rendered inside the portal, after the carousel. They read
 * what they show from context and from the library's state, so this function and the two
 * objects that hold it stay module constants; with no sidebar registered `LightboxSide`
 * renders nothing, and the header shows only what exists.
 */
const renderControls = () => (
  <>
    <LightboxHeader />
    <LightboxSide />
  </>
);
const SEQUENCE_RENDER: LightboxOptions['render'] = {
  buttonZoom: renderNoZoom,
  buttonClose: renderClose,
  controls: renderControls,
};
const SINGLE_RENDER: LightboxOptions['render'] = {
  buttonPrev: () => null,
  buttonNext: () => null,
  buttonZoom: renderNoZoom,
  buttonClose: renderClose,
  controls: renderControls,
};
/**
 * On the viewer's root while a sidebar is registered. Every rule that narrows the carousel
 * for it is scoped under this class (`route.css`), so a viewer with no sidebar matches none.
 */
const ASIDE_CLASS = 'lbx--aside';
/**
 * The width from which the sidebar exists (`route.css`, "THE VIEWER'S SIDEBAR AT ≥1280px").
 * Exported for a caller that decides in script what that stylesheet decides in CSS — the
 * project page's viewer entry (prompt 32). One string, so the two cannot drift.
 */
export const LIGHTBOX_SIDE_QUERY = '(min-width: 80rem)';
/**
 * How many frames `openFirst` waits for a picture to register before it gives up (prompt 32,
 * open decision). The page's triggers register in the commit that mounts them, so one or two
 * frames is the normal case; ten is a margin, not a polling loop.
 */
const OPEN_FIRST_FRAMES = 10;
const NO_SLIDES: SlideImage[] = [];

interface Entry {
  node: HTMLElement;
  /** The original upload's URL. Never shown as is: `buildSlide` turns it into copies. */
  src: string;
  alt: string;
}

export interface LightboxContextValue {
  /** Add a picture to the set. Returns the matching unregister. */
  register: (id: string, entry: Entry) => () => void;
  /** Open the lightbox on the picture registered under `id`. */
  open: (id: string) => void;
  /**
   * Show a detail page's title, facts and description beside the photograph (prompt 19).
   * One at a time: the last call wins. Returns the matching unregister, which clears the
   * sidebar only if it is still this one. See `LightboxAside`.
   */
  registerAside: (aside: AsideEntry) => () => void;
  /**
   * Open the lightbox on the FIRST picture of the set, in document order, with no click
   * (prompt 32). Retries for a few frames while nothing has registered yet, then gives up
   * silently. `onClose` runs once when the viewer this opened is closed. Returns a cancel:
   * stop retrying, and close the viewer this opened, if it is still showing, without
   * running `onClose`.
   */
  openFirst: (options?: OpenFirstOptions) => () => void;
}

export interface OpenFirstOptions {
  /** Called once, after the viewer this call opened has closed (Escape, backdrop, close). */
  onClose?: () => void;
}

export const LightboxContext = createContext<LightboxContextValue | null>(null);

/** The nearest group, or `null` outside one (the dashboard's forms test without one). */
export function useLightboxGroup(): LightboxContextValue | null {
  return use(LightboxContext);
}

export interface LightboxGroupProps {
  children: ReactNode;
  /**
   * The overlay's accessible strings, already translated by the caller — the library's own
   * English defaults stand in for any key left out. A client leaf does not read the
   * catalogs (AGENTS.md, prompt 8), so the public site's layout passes these in.
   */
  labels?: Labels;
  /**
   * The word between the two numbers of "3 of 12" (the header's counter and the grid's
   * cells), translated by the caller. A word, not a "/": in a Persian page a slash between
   * two numbers is mirrored by the bidi algorithm, and "12 / 3" is too easy to misread.
   * "۳ از ۱۲" is not.
   */
  counterSeparator?: string;
  /**
   * The page's locale. `fa` writes the header's counter in Persian digits, as `num()` does
   * everywhere else on the Persian site. Anything else, or nothing, is Latin.
   */
  locale?: string;
  /**
   * The sidebar rail's two buttons, translated by the caller (prompt 19). English stands
   * in for a key left out; a surface that registers no sidebar never shows them.
   *
   * `theme` and `languages` (prompt 33) are the masthead's two switches, repeated in the
   * rail under a hairline, with the words `Masthead` gives them. Each is rendered only when
   * passed: the dashboard passes neither, and its rail (it has no sidebar anyway) has none.
   *
   * `brand` (prompt 37) is the masthead's logo link, shown at the top of the sidebar; the
   * dashboard passes none, and no logo renders.
   */
  sideLabels?: Partial<Pick<SideLabels, 'details' | 'allPhotos'>> & SideSwitchLabels;
}

/** `Node.compareDocumentPosition` as a sort comparator: earlier in the page sorts first. */
function byDocumentOrder(a: Entry, b: Entry): number {
  if (a.node === b.node) return 0;
  return a.node.compareDocumentPosition(b.node) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}

export function LightboxGroup({
  children,
  labels,
  counterSeparator = 'of',
  locale,
  sideLabels,
}: LightboxGroupProps) {
  const entries = useRef(new Map<string, Entry>());
  const [view, setView] = useState<{ slides: SlideImage[]; index: number } | null>(null);
  // State, not a ref like the pictures: the sidebar is rendered, and a page registers one
  // once, so this is one render per detail page.
  const [aside, setAside] = useState<AsideEntry | null>(null);
  const [sideView, setSideView] = useState<SideView>('details');

  const register = useCallback((id: string, entry: Entry) => {
    entries.current.set(id, entry);
    return () => {
      entries.current.delete(id);
    };
  }, []);

  // What to run when the viewer `openFirst` opened is closed, and which call opened it. Both
  // are refs: neither is rendered, and `close` must read the current value, not a captured one.
  const onCloseRef = useRef<(() => void) | null>(null);
  const openedBy = useRef<symbol | null>(null);

  /** Every registered picture still in the document, in page order. */
  const ordered = useCallback(
    () =>
      [...entries.current.entries()]
        // A trigger whose node left the document between registering and this click (a
        // route transition in flight) is not a slide anybody can see.
        .filter(([, entry]) => entry.node.isConnected)
        .sort(([, a], [, b]) => byDocumentOrder(a, b)),
    [],
  );

  const show = useCallback((set: [string, Entry][], index: number) => {
    setSideView('details');
    setView({
      slides: set.map(([, entry]) => buildSlide(entry.src, entry.alt, entry.node)),
      index,
    });
  }, []);

  const open = useCallback(
    (id: string) => {
      const set = ordered();
      const index = set.findIndex(([key]) => key === id);
      if (index < 0) return;
      // A photograph clicked: this viewer closes back onto the page, never somewhere else.
      onCloseRef.current = null;
      openedBy.current = null;
      show(set, index);
    },
    [ordered, show],
  );

  const openFirst = useCallback(
    (options?: OpenFirstOptions) => {
      const token = Symbol('openFirst');
      let frame = 0;
      let cancelled = false;
      const attempt = (tries: number) => {
        if (cancelled) return;
        const set = ordered();
        if (set.length === 0) {
          if (tries < OPEN_FIRST_FRAMES) frame = requestAnimationFrame(() => attempt(tries + 1));
          return;
        }
        onCloseRef.current = options?.onClose ?? null;
        openedBy.current = token;
        show(set, 0);
      };
      attempt(0);
      return () => {
        cancelled = true;
        cancelAnimationFrame(frame);
        if (openedBy.current !== token) return;
        // Still the viewer this call opened: close it quietly — the caller is going away,
        // and its `onClose` is a navigation the visitor did not ask for.
        openedBy.current = null;
        onCloseRef.current = null;
        setView(null);
      };
    },
    [ordered, show],
  );

  const registerAside = useCallback((entry: AsideEntry) => {
    setAside(entry);
    return () => setAside(current => (current === entry ? null : current));
  }, []);

  /** Move the open viewer to `index`: the grid's cells call this. */
  const moveTo = useCallback(
    (index: number) => setView(current => (current ? { ...current, index } : current)),
    [],
  );
  // The carousel reports every slide it lands on, so `view.index` is never stale when the
  // grid marks the current photograph or the next jump is computed from it.
  const on = useMemo<LightboxOptions['on']>(
    () => ({
      view: ({ index }) =>
        setView(current => (current && current.index !== index ? { ...current, index } : current)),
    }),
    [],
  );

  const close = useCallback(() => {
    setView(null);
    // Taken BEFORE it runs, so it runs once whatever it does — a navigation can re-render
    // this group before the call returns.
    const onClose = onCloseRef.current;
    onCloseRef.current = null;
    openedBy.current = null;
    onClose?.();
  }, []);

  /**
   * The sidebar's back link (prompt 33). The group lives in the layout and does NOT close
   * when the route changes, so the press closes it. A viewer opened with an `onClose` — the
   * project page's desktop entry (prompt 32) — has its own way out, which goes BACK to the
   * list with its filters and scroll when the list is behind it: the link's navigation is
   * cancelled and `close` runs `onClose`. Any other viewer closes and the link navigates.
   * A modified or non-primary click is a new tab or window: left alone, viewer and all.
   */
  const followBack = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      if (onCloseRef.current) event.preventDefault();
      close();
    },
    [close],
  );

  /**
   * The sidebar's logo (prompt 37): the viewer closes and the link goes home. A viewer opened
   * with an `onClose` would otherwise run it — back to the list, or a replace with it — racing
   * the navigation the visitor asked for, so it is dropped first. A modified or non-primary
   * click is left alone, exactly as `followBack` leaves it.
   */
  const followHome = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
        return;
      onCloseRef.current = null;
      close();
    },
    [close],
  );

  // The native pointer while the viewer is open; the custom cursor again once it closes.
  const suspendCursor = useSuspendCursor();
  const isOpen = view !== null;
  useEffect(() => (isOpen ? suspendCursor() : undefined), [isOpen, suspendCursor]);

  const context = useMemo(
    () => ({ register, open, registerAside, openFirst }),
    [register, open, registerAside, openFirst],
  );
  const details = sideLabels?.details ?? 'Details';
  const allPhotos = sideLabels?.allPhotos ?? 'All photographs';
  // Each is a fresh object on every render of the layout; memoising the labels by their
  // strings keeps the side context — and the open sidebar — from re-rendering for nothing.
  const themeLabel = sideLabels?.theme?.label;
  const toLight = sideLabels?.theme?.toLight;
  const toDark = sideLabels?.theme?.toDark;
  const themeLabels = useMemo(
    () =>
      themeLabel !== undefined && toLight !== undefined && toDark !== undefined
        ? { label: themeLabel, toLight, toDark }
        : undefined,
    [themeLabel, toLight, toDark],
  );
  const currentLocale = sideLabels?.languages?.current;
  const nameEn = sideLabels?.languages?.names.en;
  const nameFa = sideLabels?.languages?.names.fa;
  const languageLabels = useMemo(
    () =>
      currentLocale !== undefined && nameEn !== undefined && nameFa !== undefined
        ? { current: currentLocale, names: { en: nameEn, fa: nameFa } }
        : undefined,
    [currentLocale, nameEn, nameFa],
  );
  const brandName = sideLabels?.brand?.name;
  const brandLabel = sideLabels?.brand?.label;
  const brandHref = sideLabels?.brand?.href;
  const brandLabels = useMemo(
    () =>
      brandName !== undefined && brandLabel !== undefined && brandHref !== undefined
        ? { name: brandName, label: brandLabel, href: brandHref }
        : undefined,
    [brandName, brandLabel, brandHref],
  );
  const side = useMemo<LightboxSideValue>(
    () => ({
      aside,
      view: sideView,
      setView: setSideView,
      slides: view?.slides ?? NO_SLIDES,
      index: view?.index ?? 0,
      show: moveTo,
      followBack,
      followHome,
      labels: {
        details,
        allPhotos,
        of: counterSeparator,
        theme: themeLabels,
        languages: languageLabels,
        brand: brandLabels,
      },
      locale,
    }),
    [
      aside,
      sideView,
      view,
      moveTo,
      followBack,
      followHome,
      details,
      allPhotos,
      counterSeparator,
      themeLabels,
      languageLabels,
      brandLabels,
      locale,
    ],
  );
  const single = (view?.slides.length ?? 0) <= 1;

  return (
    <LightboxContext value={context}>
      {children}
      <LightboxSideContext value={side}>
        <Lightbox
          open={view !== null}
          close={close}
          slides={view?.slides ?? []}
          index={view?.index ?? 0}
          labels={labels}
          styles={lightboxStyles}
          carousel={single ? SINGLE_CAROUSEL : SEQUENCE_CAROUSEL}
          render={single ? SINGLE_RENDER : SEQUENCE_RENDER}
          className={aside ? ASIDE_CLASS : undefined}
          controller={CONTROLLER}
          plugins={single ? SINGLE_PLUGINS : PLUGINS}
          zoom={ZOOM}
          thumbnails={lightboxThumbnails}
          on={on}
        />
      </LightboxSideContext>
    </LightboxContext>
  );
}
