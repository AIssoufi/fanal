import { Icon } from '@fanal/ui';

import type { CalendarEntry } from '../../types';
import { HeldLayer, type HeldLayerProps } from '../HeldLayer/HeldLayer';
import * as styles from './HeldCard.css';

/** Props of {@link HeldCard}. */
export interface HeldCardProps extends Pick<HeldLayerProps, 'isRefused' | 'layerRef' | 'cardRef'> {
  /** The post held; nothing renders without one. */
  entry?: Pick<CalendarEntry, 'title'>;
  /** Date aimed at, « Samedi 5 décembre à 12 h 00 », or why the place refuses the post. */
  line?: string;
}

/**
 * The post held by a finger in any view, or by a mouse from the day of a tablet or a phone: a compact
 * card with its title and the date aimed at, which the drag keeps above the pointer, so that neither
 * hides the day aimed at.
 */
export function HeldCard({
  entry,
  line = '',
  isRefused = false,
  layerRef,
  cardRef,
}: HeldCardProps) {
  if (!entry) {
    return null;
  }
  return (
    <HeldLayer isRefused={isRefused} layerRef={layerRef} cardRef={cardRef}>
      <div className={isRefused ? `${styles.card} ${styles.refusedCard}` : styles.card}>
        <span className={styles.title}>{entry.title}</span>
        <span className={styles.line}>
          {isRefused && <Icon name="alert" className={styles.icon} />}
          {line}
        </span>
      </div>
    </HeldLayer>
  );
}
