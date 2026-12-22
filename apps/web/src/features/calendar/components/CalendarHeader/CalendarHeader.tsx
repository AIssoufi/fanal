import { Button, IconButton, SegmentedControl } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { PageHeader } from '../../../../components/PageHeader/PageHeader';
import type { CalendarView } from '../../../../router/types';
import { CALENDAR_TEXTS } from '../../constants/texts';
import type { ArrowDirection } from '../../types';
import { ArrowOutline } from './ArrowOutline/ArrowOutline';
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
  /**
   * Whether the header takes the short form of a tablet, from the TabletCalendar mockup: the
   * title, the arrows and « Nouvelle publication », without « Planification », « Aujourd’hui »
   * nor the switch of the views.
   *
   * @default false
   */
  isCompact?: boolean;
  /** Arrow under the post held, whose outline fills until the page turns; none by default. */
  heldArrow?: ArrowDirection;
}

/**
 * Header of the calendar, shared by its two views as in the Calendar and CalendarWeek mockups:
 * « Planification » and the title, then the arrows of the view around « Aujourd’hui », the
 * Semaine and Mois switch and, for those who write, « Nouvelle publication ». The short form of a
 * tablet keeps the title, the arrows and « Nouvelle publication ». While a post is dragged, holding
 * it over an arrow turns the page.
 */
export function CalendarHeader({
  title = '',
  view = 'mois',
  onPrevious,
  onToday,
  onNext,
  onViewChange,
  canWrite = false,
  isCompact = false,
  heldArrow,
}: CalendarHeaderProps) {
  const labels = ARROW_LABELS[view];
  const getArrowClassName = (arrow: ArrowDirection) =>
    arrow === heldArrow ? `${styles.arrow} ${styles.heldArrow}` : styles.arrow;
  return (
    <PageHeader
      eyebrow={isCompact ? undefined : CALENDAR_TEXTS.eyebrow}
      title={title}
      actions={
        <>
          <div className={styles.navigation}>
            <IconButton
              label={labels.previous}
              icon="chevronLeft"
              variant="outlined"
              onClick={onPrevious}
              data-drop-arrow="previous"
              className={getArrowClassName('previous')}
            >
              {heldArrow === 'previous' && <ArrowOutline />}
            </IconButton>
            {!isCompact && <Button onClick={onToday}>{CALENDAR_TEXTS.today}</Button>}
            <IconButton
              label={labels.next}
              icon="chevronRight"
              variant="outlined"
              onClick={onNext}
              data-drop-arrow="next"
              className={getArrowClassName('next')}
            >
              {heldArrow === 'next' && <ArrowOutline />}
            </IconButton>
          </div>
          {!isCompact && (
            <SegmentedControl
              label={CALENDAR_TEXTS.views}
              options={VIEW_OPTIONS}
              value={view}
              onChange={onViewChange}
            />
          )}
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
