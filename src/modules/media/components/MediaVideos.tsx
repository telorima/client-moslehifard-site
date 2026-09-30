// src/modules/media/components/MediaVideos.tsx
/**
 * A media entry's Videos section (prompt 26): one player per video, in the order the owner
 * set, each with its caption under it when this language has one.
 *
 * A SERVER COMPONENT. Only the player is a client leaf (`common/components/video`), so the
 * heading, the list and the captions render on the server and the page ships the player's
 * JavaScript and nothing else. It renders NOTHING when the entry has no videos — no heading
 * over an empty list, and an entry without videos is byte for byte what it was.
 *
 * The player's accessible name is the caption when there is one, else the entry's title —
 * numbered when there are several, so a screen reader's list of media elements is not four
 * identical names. The number goes through `num` for Persian digits; the catalogs may not
 * hold a `{placeholder}` (prompt 16), so the name is assembled here.
 */
import { VideoPlayer } from '@/common/components/video';
import type { Dictionary } from '@/common/i18n';
import { cn } from '@/common/lib/utils';
import type { LocaleVideo } from '@/common/schemas/video';

export interface MediaVideosProps {
  videos: readonly LocaleVideo[];
  title: string;
  dictionary: Dictionary;
  /**
   * `true` in the split layout's media column (prompt 31): from 1024px the heading is visually
   * hidden — still in the accessibility tree — so the player's top lines up with the first
   * plate beside it. See `DesignPdf`.
   */
  inSplitColumn?: boolean;
}

export function MediaVideos({
  videos,
  title,
  dictionary,
  inSplitColumn = false,
}: MediaVideosProps) {
  const { t, num } = dictionary;
  if (videos.length === 0) return null;
  // A client leaf takes no catalog (prompt 8): the player's own words, resolved here.
  const labels = { reload: t('media.videoReload'), error: t('media.videoError') };

  return (
    <section className="detail__videos" aria-labelledby="media-videos">
      <h2 id="media-videos" className={cn('sheet__h', inSplitColumn && 'lg:sr-only')}>
        {t('media.videos')}
      </h2>
      <ol className="vlist">
        {videos.map((video, index) => (
          <li key={video.src} className="vlist__item">
            <figure className="vlist__figure">
              <VideoPlayer
                src={video.src}
                poster={video.poster}
                label={
                  video.caption || (videos.length > 1 ? `${title} · ${num(index + 1)}` : title)
                }
                labels={labels}
              />
              {video.caption && <figcaption className="vlist__cap">{video.caption}</figcaption>}
            </figure>
          </li>
        ))}
      </ol>
    </section>
  );
}
