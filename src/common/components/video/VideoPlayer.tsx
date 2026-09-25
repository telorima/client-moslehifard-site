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
 */
import { useEffect, useRef } from 'react';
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
import { useSuspendCursor } from '../layout/SiteMotion';

export interface VideoPlayerProps {
  /** `/api/media/<stored path>`. */
  src: string;
  /** `/api/media/<stored image path>`, or `null` — the browser then shows the first frame. */
  poster: string | null;
  /** The video's accessible name — the entry's title, numbered when there are several. */
  label: string;
}

export function VideoPlayer({ src, poster, label }: VideoPlayerProps) {
  const frame = useRef<HTMLDivElement>(null);
  const suspendCursor = useSuspendCursor();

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
        />
        <MediaLoadingIndicator slot="centered-chrome" noAutohide />
        <MediaControlBar className="vplayer__bar" dir="ltr">
          <MediaPlayButton />
          <MediaTimeRange />
          <MediaTimeDisplay showDuration />
          <MediaMuteButton />
          <MediaVolumeRange />
          <MediaFullscreenButton />
        </MediaControlBar>
      </MediaController>
    </div>
  );
}
