import { Button, IconButton, SegmentedControl } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { PageHeader } from '../../../../components/PageHeader/PageHeader';
import type { CalendarView } from '../../../../router/types';
import { CALENDAR_TEXTS } from '../../constants/texts';
import * as styles from './CalendarHeader.css';
import { ARROW_LABELS, NEW_POST_CLASS_NAME, VIEW_OPTIONS } from './constants';

/** Props of {@link CalendarHeader}. */
export interface CalendarHeaderProps {
  /** Title of the month or the week shown, « Décembre 2026 »; empty by default. */
  title?: string;
  /**
   * View shown, which names the arrows and presses its switch.
   *
   * @default 'mois'
   */
  view?: CalendarView;
  /** Called by the left arrow, to show the month or the week before. */
  onPrevious?: () => void;
  /** Called by « Aujourd’hui ». */
  onToday?: () => void;
  /** Called by the right arrow, to show the month or the week after. */
  onNext?: () => void;
  /** Called with the view that the switch asks for. */
  onViewChange?: (view: CalendarView) => void;
  /**
   * Whether the user writes posts, and gets « Nouvelle publication ».
   *
   * @default false
   */
  canWrite?: boolean;
}

/**
 * Header of the calendar, shared by its two views as in the Calendar and CalendarWeek mockups:
 * « Planification » and the title, then the arrows of the view around « Aujourd’hui », the
 * Semaine and Mois switch and, for those who write, « Nouvelle publication ».
 */
export function CalendarHeader({
  title = '',
  view = 'mois',
  onPrevious,
  onToday,
  onNext,
  onViewChange,
  canWrite = false,
}: CalendarHeaderProps) {
  const labels = ARROW_LABELS[view];
  return (
    <PageHeader
      eyebrow={CALENDAR_TEXTS.eyebrow}
      title={title}
      actions={
        <>
          <div className={styles.navigation}>
            <IconButton
              label={labels.previous}
              icon="chevronLeft"
              variant="outlined"
              onClick={onPrevious}
            />
            <Button onClick={onToday}>{CALENDAR_TEXTS.today}</Button>
            <IconButton
              label={labels.next}
              icon="chevronRight"
              variant="outlined"
              onClick={onNext}
            />
          </div>
          <SegmentedControl
            label={CALENDAR_TEXTS.views}
            options={VIEW_OPTIONS}
            value={view}
            onChange={onViewChange}
          />
          {canWrite && (
            <Link to="/publier" className={NEW_POST_CLASS_NAME}>
              {CALENDAR_TEXTS.newPost}
            </Link>
          )}
        </>
      }
    />
  );
}
