import { Icon } from '@fanal/ui';

import type { MediaResponse } from '../../../../../api/types';
import { COMPOSE_TEXTS } from '../../../constants/texts';
import { MediaThumbnail } from '../../MediaThumbnail/MediaThumbnail';
import * as styles from './MediaRow.css';

/** Props of {@link MediaRow}. */
export interface MediaRowProps {
  /** Media of the post, in their order; none by default. */
  media?: readonly MediaResponse[];
  /**
   * Whether "Ajouter un média" shows: the post may change and shows fewer media than it may.
   *
   * @default false
   */
  canAdd?: boolean;
  /** Called by "Ajouter un média", to open the dialog of the library. */
  onAdd?: () => void;
}

/** Media of a post that has none. */
const NO_MEDIA: readonly MediaResponse[] = [];

/**
 * Media of the post under its text, from the Main mockup: a square per media, in the order of the
 * post, then the dashed "Ajouter un média" that opens the dialog of the library. Each square is
 * named by its media for screen readers. Renders nothing without media nor a way to add one.
 */
export function MediaRow({ media = NO_MEDIA, canAdd = false, onAdd }: MediaRowProps) {
  const hasMedia = media.length > 0;
  if (!hasMedia && !canAdd) {
    return null;
  }

  return (
    <div className={styles.row}>
      {hasMedia && (
        <ul className={styles.tiles}>
          {media.map((item) => (
            <li key={item.id} className={styles.tile}>
              <span role="img" aria-label={item.name} className={styles.picture}>
                <MediaThumbnail media={item} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {canAdd && (
        <button type="button" aria-haspopup="dialog" className={styles.add} onClick={onAdd}>
          <Icon name="plus" />
          {COMPOSE_TEXTS.addMedia}
        </button>
      )}
    </div>
  );
}
