/**
 * The video player — `media-chrome`, wrapped once (prompt 26).
 *
 * `VideoPlayer` is a client leaf around a native `<video>`: the browser loads, buffers and
 * seeks through ordinary Range requests to `/api/media`, and media-chrome draws the controls
 * in the site's tokens (`.vplayer` in `route.css`). The library is reached from nowhere
 * else, so its version and its re-skin each have exactly one place to change — the pattern
 * `common/components/lightbox/` set for `yet-another-react-lightbox`.
 */
export { VideoPlayer, type VideoPlayerProps } from './VideoPlayer';
