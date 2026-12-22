import { CalendarEvent, Icon } from '@fanal/ui';
import type { Ref } from 'react';

import type { CalendarEntry } from '../../types';
import { HeldLayer, type HeldLayerProps } from '../HeldLayer/HeldLayer';
import * as styles from './HeldEvent.css';

/** Props of {@link HeldEvent}. */
export interface HeldEventProps extends Pick<HeldLayerProps, 'isRefused' | 'layerRef' | 'cardRef'> {
  /** The post held; nothing renders without one. */
  entry?: CalendarEntry;
  /** Where its card was in the window when it was pressed; the compact card keeps its height too. */
  place?: Pick<DOMRect, 'left' | 'top' | 'width'> & Partial<Pick<DOMRect, 'height'>>;
  /** Time aimed at, `HH:MM`, shown in place of that of the post; that of the post by default. */
  time?: string;
  /**
   * Whether the card takes the short form of the week.
   *
   * @default false
   */
  compact?: boolean;
  /**
   * Why the place refuses the post, written by the card, which hides the place itself in the week;
   * nothing is written without it, or over a place that takes the post.
   */
  refusal?: string;
  /** Ref of that reason, which the drag places below the card, or above it. */
  refusalRef?: Ref<HTMLSpanElement>;
}

/**
 * The post held under a mouse or a pen, over the page, at the size and the point where it was taken. It
 * is hidden from screen readers, which hear the steps of the drag in the live region.
 */
export function HeldEvent({
  entry,
  place,
  time,
  compact = false,
  isRefused = false,
  refusal,
  refusalRef,
  layerRef,
  cardRef,
}: HeldEventProps) {
  if (!entry || !place) {
    return null;
  }
  const { left, top, width } = place;
  const height = compact ? place.height : undefined;
  const hasRefusal = isRefused && refusal !== undefined;
  return (
    <HeldLayer
      isRefused={isRefused}
      layerRef={layerRef}
      cardRef={cardRef}
      place={{ left, top, width, height }}
    >
      <CalendarEvent
        status={entry.status}
        time={time ?? entry.time}
        title={entry.title}
        networks={entry.networks}
        compact={compact}
        moveState="lifted"
        className={styles.event}
      />
      {hasRefusal && (
        <span ref={refusalRef} className={styles.refusal}>
          <Icon name="alert" className={styles.refusalIcon} />
          {refusal}
        </span>
      )}
    </HeldLayer>
  );
}
