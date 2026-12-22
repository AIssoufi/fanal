import { CalendarEvent } from '@fanal/ui';
import type { Ref } from 'react';

import type { CalendarEntry } from '../../types';
import * as styles from './HeldEvent.css';

/** Props of {@link HeldEvent}. */
export interface HeldEventProps {
  /** The post held; nothing renders without one. */
  entry?: CalendarEntry;
  /** Where its card was in the window when it was pressed. */
  place?: Pick<DOMRect, 'left' | 'top' | 'width'>;
  /**
   * Whether the day under the pointer refuses the post.
   *
   * @default false
   */
  isRefused?: boolean;
  /** Ref of the layer that covers the page. */
  layerRef?: Ref<HTMLDivElement>;
  /** Ref of the card, which the drag moves under the pointer. */
  cardRef?: Ref<HTMLDivElement>;
}

/**
 * The post held under the pointer, over the page, at the size and the point where it was taken. It
 * is hidden from screen readers, which hear the steps of the drag in the live region.
 */
export function HeldEvent({ entry, place, isRefused = false, layerRef, cardRef }: HeldEventProps) {
  if (!entry || !place) {
    return null;
  }
  const { left, top, width } = place;
  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      className={isRefused ? `${styles.layer} ${styles.refusedLayer}` : styles.layer}
    >
      <div ref={cardRef} className={styles.card} style={{ left, top, width }}>
        <CalendarEvent
          status={entry.status}
          time={entry.time}
          title={entry.title}
          networks={entry.networks}
          moveState="lifted"
          className={styles.event}
        />
      </div>
    </div>
  );
}
