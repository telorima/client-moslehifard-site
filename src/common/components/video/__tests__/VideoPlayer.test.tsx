/**
 * `VideoPlayer` (prompt 31): the reload button in the control bar, and the error overlay.
 *
 * media-chrome's custom elements are stubbed to plain elements that render their children
 * (jsdom needs none of their shadow DOM), and jsdom does not implement media loading or
 * playback, so `load` and `play` are spies and the element's state is set per test.
 */
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';

vi.mock('media-chrome/react', () => {
  const Pass = ({ children, className }: { children?: ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  );
  const None = () => null;
  return {
    MediaController: Pass,
    MediaControlBar: Pass,
    MediaLoadingIndicator: None,
    MediaPlayButton: None,
    MediaTimeRange: None,
    MediaTimeDisplay: None,
    MediaMuteButton: None,
    MediaVolumeRange: None,
    MediaFullscreenButton: None,
  };
});
vi.mock('../../layout/SiteMotion', () => ({ useSuspendCursor: () => () => () => undefined }));

const { VideoPlayer } = await import('../VideoPlayer');

const LABELS = { reload: 'Reload video', error: 'The video could not be played.' };

function renderPlayer() {
  const utils = render(
    <VideoPlayer
      src="/api/media/2026/09/0123456789abcdef0123456789abcdef.mp4"
      poster={null}
      label="The lecture"
      labels={LABELS}
    />,
  );
  const video = utils.container.querySelector('video') as HTMLVideoElement;
  return { ...utils, video };
}

/** The element's playback state, which jsdom does not track. */
function setState(video: HTMLVideoElement, state: { time: number; paused: boolean }) {
  let time = state.time;
  Object.defineProperty(video, 'currentTime', {
    configurable: true,
    get: () => time,
    set: (value: number) => {
      time = value;
    },
  });
  Object.defineProperty(video, 'paused', { configurable: true, get: () => state.paused });
  Object.defineProperty(video, 'ended', { configurable: true, get: () => false });
}

let load: MockInstance<() => void>;
let play: MockInstance<() => Promise<void>>;
let pause: MockInstance<() => void>;

beforeEach(() => {
  load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => undefined);
  play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(() => Promise.resolve());
  pause = vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
});

describe('VideoPlayer — reload', () => {
  it('puts a named reload button in the control bar', () => {
    const { container } = renderPlayer();
    const button = screen.getByRole('button', { name: 'Reload video' });
    expect(container.querySelector('.vplayer__bar')).toContainElement(button);
  });

  it('calls load(), then restores the position and resumes when it was playing', async () => {
    const user = userEvent.setup();
    const { video } = renderPlayer();
    setState(video, { time: 42, paused: false });

    await user.click(screen.getByRole('button', { name: 'Reload video' }));
    expect(load).toHaveBeenCalledTimes(1);

    video.currentTime = 0; // what a reload does
    fireEvent(video, new Event('loadedmetadata'));
    expect(video.currentTime).toBe(42);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it('does not start a paused video', async () => {
    const user = userEvent.setup();
    const { video } = renderPlayer();
    setState(video, { time: 7, paused: true });

    await user.click(screen.getByRole('button', { name: 'Reload video' }));
    fireEvent(video, new Event('loadedmetadata'));
    expect(video.currentTime).toBe(7);
    expect(play).not.toHaveBeenCalled();
  });

  it('takes Space and Enter itself — the controller never sees them', async () => {
    const user = userEvent.setup();
    const { container } = renderPlayer();
    const controller = container.querySelector('.vplayer') as HTMLElement;
    const seen = vi.fn();
    controller.addEventListener('keydown', seen);

    screen.getByRole('button', { name: 'Reload video' }).focus();
    await user.keyboard(' ');
    await user.keyboard('{Enter}');
    expect(load).toHaveBeenCalledTimes(2);
    expect(seen).not.toHaveBeenCalled();
  });
});

describe('VideoPlayer — the error overlay', () => {
  it('appears when the video had already failed before the player mounted', () => {
    // A missing file fails before hydration; the element holds the error, no event is seen.
    // jsdom has no `error` on media elements, so one is defined for this test and removed.
    Object.defineProperty(HTMLMediaElement.prototype, 'error', {
      configurable: true,
      get: () => ({ code: 4 }),
    });
    try {
      renderPlayer();
      expect(screen.getByRole('alert')).toHaveTextContent('The video could not be played.');
    } finally {
      Reflect.deleteProperty(HTMLMediaElement.prototype, 'error');
    }
  });

  it('appears on the video’s error event, with the message and the reload', async () => {
    const user = userEvent.setup();
    const { container, video } = renderPlayer();
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.error(video);
    const overlay = screen.getByRole('alert');
    expect(overlay).toHaveTextContent('The video could not be played.');
    expect(overlay).toHaveAttribute('slot', 'centered-chrome');
    expect(screen.getAllByRole('button', { name: 'Reload video' })).toHaveLength(2);

    setState(video, { time: 0, paused: true });
    await user.click(overlay.querySelector('button')!);
    expect(load).toHaveBeenCalledTimes(1);
    expect(container.querySelector('.vplayer__error')).toBeNull();
  });
});

describe('VideoPlayer — it stops when its page is left (prompt 33)', () => {
  function Page({ mode }: { mode: 'visible' | 'hidden' }) {
    return (
      <Activity mode={mode}>
        <VideoPlayer
          src="/api/media/2026/09/0123456789abcdef0123456789abcdef.mp4"
          poster={null}
          label="The lecture"
          labels={LABELS}
        />
      </Activity>
    );
  }

  it('pauses on unmount', () => {
    const { unmount } = renderPlayer();
    expect(pause).not.toHaveBeenCalled();
    unmount();
    expect(pause).toHaveBeenCalledTimes(1);
  });

  it('pauses when Activity hides the page, and does not play again when it is shown', () => {
    const { rerender, container } = render(<Page mode="visible" />);
    const video = container.querySelector('video')!;
    rerender(<Page mode="hidden" />);
    expect(pause).toHaveBeenCalledTimes(1);
    expect(pause.mock.contexts[0]).toBe(video);

    rerender(<Page mode="visible" />);
    expect(play).not.toHaveBeenCalled();
  });
});
