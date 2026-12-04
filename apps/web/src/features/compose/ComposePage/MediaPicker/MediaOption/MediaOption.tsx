import type { MediaResponse } from '../../../../../api/types';
import { MediaThumbnail } from '../../MediaThumbnail/MediaThumbnail';
import * as styles from './MediaOption.css';

/** Props of {@link MediaOption}. */
export interface MediaOptionProps {
  /** Media of the library; without one, nothing renders. */
  media?: MediaResponse;
  /** Kind of the media and day of its upload, under its name: "Photo · 2 déc.". */
  meta?: string;
  /** Rank of the media among the chosen ones, from 1; none while it is not chosen. */
  rank?: number;
  /**
   * Whether the media cannot be chosen, once the most media are chosen.
   *
   * @default false
   */
  disabled?: boolean;
  /** Called when the user chooses the media, or leaves it out. */
  onToggle?: () => void;
}

/**
 * Media of the library in the "Ajouter un média" dialog, from the MediaPicker mockup: a toggle
 * button (`aria-pressed`) with the picture, the name and the kind of the media, and in a corner
 * its rank among the chosen media, which sets their order in the post.
 */
export function MediaOption({ media, meta, rank, disabled = false, onToggle }: MediaOptionProps) {
  if (!media) {
    return null;
  }
  const isSelected = rank !== undefined && rank > 0;

  return (
    <button
      type="button"
      aria-pressed={isSelected}
      disabled={disabled}
      className={styles.optionRecipe({ selected: isSelected })}
      onClick={onToggle}
    >
      <MediaThumbnail media={media} className={styles.picture} />
      <span className={styles.name}>{media.name}</span>{' '}
      {meta && <span className={styles.meta}>{meta}</span>}
      <span aria-hidden="true" className={styles.badgeRecipe({ selected: isSelected })}>
        {isSelected ? rank : ''}
      </span>
    </button>
  );
}
