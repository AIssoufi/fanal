import type { MediaResponse } from '../../../../api/types';
import * as styles from './MediaThumbnail.css';

/** Props of {@link MediaThumbnail}. */
export interface MediaThumbnailProps {
  /** Media to show, with the address of its file; without one, nothing renders. */
  media?: Pick<MediaResponse, 'kind' | 'url'>;
  /**
   * Text of an image for screen readers, such as its description in a preview. A video is always
   * left to the text around it.
   *
   * @default '' (decorative: the text around it names the media)
   */
  alt?: string;
  /** Class added to the picture, to give it its size and its corners. */
  className?: string;
}

/**
 * Picture of a media of the library: the image itself, or the first frame of a video, which
 * neither plays nor takes the focus. It fills the box of its class and crops to it.
 */
export function MediaThumbnail({ media, alt = '', className }: MediaThumbnailProps) {
  if (!media) {
    return null;
  }
  const classes = className ? `${styles.thumbnail} ${className}` : styles.thumbnail;
  if (media.kind === 'video') {
    return (
      <video
        src={media.url}
        className={classes}
        aria-hidden="true"
        tabIndex={-1}
        muted
        playsInline
        preload="metadata"
      />
    );
  }
  return <img src={media.url} alt={alt} className={classes} loading="lazy" decoding="async" />;
}
