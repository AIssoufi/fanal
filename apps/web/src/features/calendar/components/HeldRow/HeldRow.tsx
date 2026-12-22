import type { CalendarEntry } from '../../types';
import { entryRecipe } from '../DayEntries/DayEntries.css';
import { DayEntryContent } from '../DayEntries/DayEntryContent/DayEntryContent';
import { HeldLayer, type HeldLayerProps } from '../HeldLayer/HeldLayer';
import * as styles from './HeldRow.css';

/** Props of {@link HeldRow}. */
export interface HeldRowProps extends Pick<HeldLayerProps, 'isRefused' | 'layerRef' | 'cardRef'> {
  /** The post held; nothing renders without one. */
  entry?: CalendarEntry;
  /** Where its row was in the window when it was pressed; nothing renders without it. */
  place?: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>;
}

/**
 * A post of the day of a tablet or a phone, held by a mouse or a pen: its row keeps its size and the
 * point where it was taken, without « Déplacer ».
 */
export function HeldRow({ entry, place, ...layer }: HeldRowProps) {
  if (!entry || !place) {
    return null;
  }
  const { left, top, width, height } = place;
  return (
    <HeldLayer {...layer} place={{ left, top, width, height }}>
      <div className={`${entryRecipe({ status: entry.status })} ${styles.row}`}>
        <DayEntryContent entry={entry} />
      </div>
    </HeldLayer>
  );
}
