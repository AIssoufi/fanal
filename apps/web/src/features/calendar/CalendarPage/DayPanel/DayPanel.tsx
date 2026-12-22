import { Card } from '@fanal/ui';
import type { Ref } from 'react';

import { DayEntries } from '../../components/DayEntries/DayEntries';
import { CALENDAR_TEXTS } from '../../constants/texts';
import type { CalendarEntry } from '../../types';
import * as styles from './DayPanel.css';

/** Props of {@link DayPanel}. */
export interface DayPanelProps {
  /** Title of the day, « Aujourd’hui, jeudi 3 décembre »; the card has no head without it. */
  title?: string;
  /** Posts of the day, the earliest first. Without posts, the card says so. */
  entries?: readonly CalendarEntry[];
  /** Called with the id of a post by its « Déplacer ». */
  onMove?: (postId: string) => void;
  /** Ref of the title, which takes the focus once a post left the day. */
  titleRef?: Ref<HTMLHeadingElement>;
}

/**
 * The posts of the day chosen on a tablet, under the month, from the TabletCalendar mockup: each
 * one with its time, its title, its state and its networks, a link to its week, where it shows in
 * detail, and « Déplacer » for the user who may move it; « Rien de prévu ce jour-là. » without any.
 */
export function DayPanel({ title, entries = [], onMove, titleRef }: DayPanelProps) {
  return (
    <Card title={title} titleRef={titleRef}>
      {entries.length === 0 ? (
        <p className={styles.empty}>{CALENDAR_TEXTS.nothingThatDay}</p>
      ) : (
        <DayEntries entries={entries} onMove={onMove} moveButton="text" />
      )}
    </Card>
  );
}
