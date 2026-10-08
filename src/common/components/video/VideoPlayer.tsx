// src/common/components/video/VideoPlayer.tsx
'use client';
/**
 * One stored video, played by the visitor's browser, in controls drawn with the site's
 * tokens (prompt 26).
 *
 * ═══ THE BROWSER DOES THE WORK ════════════════════════════════════════════════════
 * This is a plain `<video src="/api/media/…">`. Loading, buffering and seeking are the
 * browser's own, through ordinary HTTP Range requests that `/api/media` answers with 206
 * (see that route). There is no streaming server, no HLS/DASH manifest and no transcoding:
 * the file on disk is the file that plays. `preload="metadata"` fetches the first bytes and
 * the index — enough for the duration and the first frame — and nothing more until play.
 *
 * ═══ WHY media-chrome, AND WHY ONLY HERE ══════════════════════════════════════════
 * A bare `<video controls>` works with no dependency, but its controls are drawn by each
 * browser, differ between Chrome, Safari and Firefox, and cannot take this site's tokens.
 * media-chrome WRAPS the native element rather than replacing it — the `<video>` below is
 * the real one, in the `media` slot — so the browser still does all the loading, and the
 * controls are custom elements re-skinned through CSS custom properties (`.vplayer` in
 * `route.css`). AGENTS.md's Bans section records it as the third deliberate dependency.
 * Like the lightbox, it is reached from THIS FOLDER ONLY: nothing else imports
 * `media-chrome`, so its version and its re-skin each have one place to change.
 *
 * ═══ LEFT TO RIGHT IN BOTH LOCALES ════════════════════════════════════════════════
 * The control bar is `dir="ltr"` on `/fa` too. A timeline runs left to right in RTL
 * interfaces as well — YouTube, Aparat and every OS media player do it — because it is a
 * picture of time, not a line of text; mirroring it would make "forward" point backwards.
 *
 * ═══ THE STRINGS ══════════════════════════════════════════════════════════════════
 * A client leaf takes no catalog (prompt 8), so the one string this component owns — the
 * video's accessible name — arrives as `label`. The controls' own aria labels ("play",
 * "mute", "enter fullscreen") are media-chrome's: 4.19.2 ships translations for de, en, es,
 * fr, pt, zh-CN and zh-TW and NONE for Persian, so they stay in English on `/fa`. Recorded
 * in AGENTS.md as a known gap.
 *
 * ═══ THE NATIVE POINTER IN FULLSCREEN ═════════════════════════════════════════════
 * `html.has-cursor` hides the native pointer while the site's custom cursor is live, and
 * `#cursor` is outside the element media-chrome puts in fullscreen — so a fullscreen video
 * had no pointer at all. The lightbox met the same thing in prompt 22; the answer is the
 * same: while THIS player is fullscreen the custom cursor is suspended (`useSuspendCursor`)
 * and the page gets the native pointer back. A no-op with no custom cursor.
 *
 * ═══ RELOAD, AND THE ERROR OVERLAY (prompt 31) ════════════════════════════════════
 * A plain `<button>` in the control bar (media-chrome takes light-DOM children there; it is
 * styled through `.vplayer__bar` with the on-image tokens) reloads the video: `load()`, then,
 * once `loadedmetadata` fires, the position it had and — only if it was playing — playback.
 * When the `<video>` fires `error` — or already holds one when the player mounts, because a
 * missing file fails before hydration — a centred overlay in the `centered-chrome` slot (where
 * the loading indicator sits) says so, with the same button. Its words arrive in `labels`.
 *
 * THE BUTTON TAKES ITS OWN ENTER AND SPACE. `<media-controller>` listens for keys on itself:
 * it cancels Space's keydown (so a plain button would never be clicked by it) and toggles
 * playback on the keyup. The button handles both keys and stops them there, so pressing it
 * reloads and does nothing else.
 *
 * ═══ IT STOPS WHEN ITS PAGE IS LEFT (prompt 33) ══════════════════════════════════
 * A page navigated away from is HIDDEN by React's `<Activity>`, not unmounted (Cache
 * Components), so a playing `<video>` went on playing — and was heard — on the next page.
 * `usePauseOnLeave` pauses it, and leaves fullscreen if this player's frame holds it, in the
 * layout-effect cleanup Activity runs when it hides the page (and React on a real unmount).
 * Coming back shows it paused where it was; nothing resumes on its own.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MediaControlBar,
  MediaController,
  MediaFullscreenButton,
  MediaLoadingIndicator,
  MediaMuteButton,
  MediaPlayButton,
  MediaTimeDisplay,
  MediaTimeRange,
  MediaVolumeRange,
} from 'media-chrome/react';
import { usePauseOnLeave } from '@/common/hooks/usePauseOnLeave';
import { ReloadIcon } from '@/common/icons/outline';
import { useSuspendCursor } from '../layout/SiteMotion';

export interface VideoPlayerProps {
  /** `/api/media/<stored path>`. */
  src: string;
  /** `/api/media/<stored image path>`, or `null` — the browser then shows the first frame. */
  poster: string | null;
  /** The video's accessible name — the entry's title, numbered when there are several. */
  label: string;
  /** The player's own words (prompt 31): the reload button's name and the error message. */
  labels: {
    reload: string;
    error: string;
  };
}

export function VideoPlayer({ src, poster, label, labels }: VideoPlayerProps) {
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const suspendCursor = useSuspendCursor();
  usePauseOnLeave(video, frame);

  // A file that fails fast fails BEFORE hydration: the server-rendered `<video>` starts loading
  // at once, and its `error` event fires before React has attached `onError` (seen in the
  // browser with a missing file: `error.code` 4 and no overlay). So the element is asked too.
  useEffect(() => {
    if (video.current?.error) setFailed(true);
  }, []);

  /** Load the file again, and come back to where it was — see the header. */
  const reload = useCallback(() => {
    const element = video.current;
    if (!element) return;
    const time = element.currentTime;
    const playing = !element.paused && !element.ended;
    setFailed(false);
    element.addEventListener(
      'loadedmetadata',
      () => {
        element.currentTime = time;
        // A refused play (autoplay policy) leaves the video paused at its place; nothing to do.
        if (playing) element.play().catch(() => undefined);
      },
      { once: true },
    );
    element.load();
  }, []);

  /**
   * Enter and Space are the button's, not the controller's hotkeys — see the header. A NATIVE
   * listener on the button: React handles events at the root, after they have bubbled through
   * `<media-controller>`, so a React `stopPropagation` would come too late.
   */
  const ownKeys = useCallback(
    (button: HTMLButtonElement | null) => {
      if (!button) return;
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        event.stopPropagation();
        reload();
      };
      button.addEventListener('keydown', onKeyDown);
      return () => button.removeEventListener('keydown', onKeyDown);
    },
    [reload],
  );

  const reloadButton = (
    <button
      type="button"
      className="vplayer__reload"
      aria-label={labels.reload}
      ref={ownKeys}
      onClick={reload}
    >
      <ReloadIcon />
    </button>
  );

  useEffect(() => {
    let release: (() => void) | null = null;
    const onChange = () => {
      const fullscreen = document.fullscreenElement;
      const ours = fullscreen !== null && frame.current?.contains(fullscreen) === true;
      if (ours && !release) release = suspendCursor();
      if (!ours && release) {
        release();
        release = null;
      }
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      release?.();
    };
  }, [suspendCursor]);

  return (
    <div ref={frame} className="vplayer__frame">
      <MediaController className="vplayer">
        <video
          ref={video}
          slot="media"
          src={src}
          poster={poster ?? undefined}
          preload="metadata"
          playsInline
          aria-label={label}
          /*
            What `<media-controller>` sets on its media element the moment the custom element
            upgrades — which is BEFORE React hydrates, so a server render without it is a
            hydration mismatch on every player. The controller owns the keyboard (space,
            arrows, `f`, `m`), and its buttons are the tab stops; the element itself is not.
          */
          tabIndex={-1}
          onError={() => setFailed(true)}
        />
        {/* Nothing is loading once it has failed — and the indicator's box would push the
            overlay off centre in the shared slot. */}
        {failed ? null : <MediaLoadingIndicator slot="centered-chrome" noAutohide />}
        {failed && (
          <div slot="centered-chrome" className="vplayer__error" role="alert">
            <p className="vplayer__msg">{labels.error}</p>
            {reloadButton}
          </div>
        )}
        <MediaControlBar className="vplayer__bar" dir="ltr">
          <MediaPlayButton />
          <MediaTimeRange />
          <MediaTimeDisplay showDuration />
          <MediaMuteButton />
          <MediaVolumeRange />
          {reloadButton}
          <MediaFullscreenButton />
        </MediaControlBar>
      </MediaController>
    </div>
  );
}
