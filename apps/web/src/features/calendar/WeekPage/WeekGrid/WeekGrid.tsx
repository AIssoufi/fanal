import { visuallyHidden } from '@fanal/ui';
import type { Ref } from 'react';

import type { ZonedDateTime } from '../../../../utils/timeZones';
import { WEEK_EVENT_OFFSET_PX } from '../../constants/calendar';
import { CALENDAR_TEXTS } from '../../constants/texts';
import type { CalendarEntry, WeekDay } from '../../types';
import { formatDayLabel, formatShortWeekday } from '../../utils/days';
import { listHourLabels } from '../../utils/week';
import {
  type DropSlot,
  getPastHeight,
  getSlotTop,
  isHourHidden,
  isRowPast,
} from '../../utils/weekDrag';
import {
  countOffHours,
  getOffHoursStyle,
  type NowLine,
  type OffHoursCounts,
  type OffHoursRow,
  placeDayEntries,
} from '../../utils/weekLayout';
import { OFF_HOURS_LABELS } from './constants';
import { DropOutline } from './DropOutline/DropOutline';
import { useSteadyOffHours } from './hooks/useSteadyOffHours/useSteadyOffHours';
import { OffHoursCell } from './OffHoursCell/OffHoursCell';
import { rowLine } from './OffHoursCell/OffHoursCell.css';
import { pastWash } from './pastWash.css';
import * as styles from './WeekGrid.css';
import { type EventDragProps, WeekGridEvents } from './WeekGridEvents/WeekGridEvents';

/** Hours of the week, « 08:00 » to « 19:00 ». */
const HOUR_LABELS = listHourLabels();

/** Posts of a week without them. */
const NO_ENTRIES: ReadonlyMap<string, readonly CalendarEntry[]> = new Map();

/** Props of {@link WeekGrid}. */
export interface WeekGridProps extends EventDragProps {
  /** Days of the week, from Monday; an empty week without them. */
  days?: readonly WeekDay[];
  /** Posts of each day, by `YYYY-MM-DD`. */
  entriesByDay?: ReadonlyMap<string, readonly CalendarEntry[]>;
  /** Day that it is, `YYYY-MM-DD`, drawn on the accent color. */
  today?: string;
  /** Id of the post detailed, outlined and pressed. */
  selectedId?: string;
  /** Called with the id of the post that the user picks. */
  onSelect?: (id: string) => void;
  /** Line of the time it is, in the day of today; none by default. */
  nowLine?: NowLine;
  /**
   * Whether the posts are those of another week, still loading.
   *
   * @default false
   */
  isUpdating?: boolean;
  /**
   * Whether a post is held over the week: what has passed is then washed, and the rows out of the
   * hours stay as they are.
   *
   * @default false
   */
  isHeld?: boolean;
  /** Day and time it is, on the clock of the user; nothing is washed without it. */
  now?: ZonedDateTime;
  /** What the place under the post held does with it, if any. */
  dropSlot?: DropSlot;
  /** Ref of the week, which scrolls sideways on a narrow screen. */
  gridRef?: Ref<HTMLElement>;
}

/**
 * Week of the calendar, from the CalendarWeek mockup: the hours from 08:00 to 20:00 on the left,
 * then each day under its short weekday and its number, with its posts at their time, side by
 * side when they would cover each other. Each post is a button that details it, pressed and
 * outlined while it is detailed. A post before 08:00 or after 19:00 keeps its time in a row above
 * or under the hours, « Avant 8 h » or « Après 19 h », shown only when the week has one. Today
 * shows its number on the accent color and the line of the time it is, and is the current date
 * for assistive technologies, which read each day in full, its rows out of the hours included.
 * The week takes the focus, so that the keyboard scrolls it on a narrow screen.
 *
 * While a post is held, what has passed is washed, the day under it is tinted, a dashed outline
 * shows its slot, or that the slot has passed, and the column of the hours shows the exact time.
 */
export function WeekGrid({
  days = [],
  entriesByDay = NO_ENTRIES,
  today,
  selectedId,
  onSelect,
  nowLine,
  isUpdating = false,
  isHeld = false,
  now,
  dropSlot,
  gridRef,
  ...dragProps
}: WeekGridProps) {
  const offHours = useSteadyOffHours({
    counts: countOffHours({ days, entriesByDay }),
    pageKey: `${days[0]?.date ?? ''}${isUpdating ? ' loading' : ''}`,
    isHeld,
  });
  const markedTime = dropSlot?.time;
  const beforeStyle = getOffHoursStyle(offHours.before);
  const afterStyle = getOffHoursStyle(offHours.after);
  return (
    // The week scrolls on a narrow screen: it takes the focus, so that the keyboard scrolls it.
    <section
      ref={gridRef}
      aria-label={CALENDAR_TEXTS.weekGrid}
      aria-busy={isUpdating}
      tabIndex={0}
      className={styles.grid}
    >
      <div className={styles.content}>
        <div aria-hidden="true" className={styles.heads}>
          <span className={styles.corner} />
          {days.map(({ date, dayNumber }) => {
            const isToday = date === today;
            const isTarget = isTargetDay({ date, dropSlot });
            return (
              <span
                key={date}
                className={isTarget ? `${styles.head} ${styles.targetHead}` : styles.head}
              >
                <span
                  className={
                    isTarget ? `${styles.weekday} ${styles.targetWeekday}` : styles.weekday
                  }
                >
                  {formatShortWeekday(date)}
                </span>
                <span
                  className={
                    isToday ? `${styles.dayNumber} ${styles.todayNumber}` : styles.dayNumber
                  }
                >
                  {dayNumber}
                </span>
              </span>
            );
          })}
        </div>
        <div className={styles.body}>
          <div aria-hidden="true" className={styles.hours}>
            {beforeStyle !== undefined && (
              <span className={`${styles.offHoursLabel} ${rowLine.before}`} style={beforeStyle}>
                {OFF_HOURS_LABELS.before}
              </span>
            )}
            <span className={styles.hourList}>
              {HOUR_LABELS.map((label) => (
                <span
                  key={label}
                  className={
                    isHourHidden({ hour: label, markedTime })
                      ? `${styles.hour} ${styles.hiddenHour}`
                      : styles.hour
                  }
                >
                  {label}
                </span>
              ))}
              {markedTime !== undefined && (
                <span
                  className={styles.mark}
                  style={{ top: `${String(getSlotTop(markedTime))}px` }}
                >
                  {markedTime}
                </span>
              )}
            </span>
            {afterStyle !== undefined && (
              <span className={`${styles.offHoursLabel} ${rowLine.after}`} style={afterStyle}>
                {OFF_HOURS_LABELS.after}
              </span>
            )}
          </div>
          <ol className={styles.days}>
            {days.map(({ date }) => (
              <WeekGridDay
                key={date}
                date={date}
                entries={entriesByDay.get(date)}
                isToday={date === today}
                selectedId={selectedId}
                onSelect={onSelect}
                nowTop={nowLine?.date === date ? nowLine.top : undefined}
                offHours={offHours}
                now={isHeld ? now : undefined}
                dropSlot={dropSlot?.date === date ? dropSlot : undefined}
                {...dragProps}
              />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/** Parameters of {@link isTargetDay}. */
interface IsTargetDayParams extends Pick<WeekGridProps, 'dropSlot'> {
  /** The day, `YYYY-MM-DD`. */
  date: string;
}

/** Tells whether a day has the place under the post held, and that place takes the post. */
function isTargetDay({ date, dropSlot }: IsTargetDayParams): boolean {
  return dropSlot?.kind === 'open' && dropSlot.date === date;
}

/** Props of {@link WeekGridDay}. */
interface WeekGridDayProps extends EventDragProps {
  /** The day, `YYYY-MM-DD`. */
  date: string;
  /** Its posts, the earliest first. */
  entries: readonly CalendarEntry[] | undefined;
  /** Whether it is today. */
  isToday: boolean;
  /** Id of the post detailed. */
  selectedId: string | undefined;
  /** Called with the id of the post that the user picks. */
  onSelect: ((id: string) => void) | undefined;
  /** Distance of the line of the time it is from the top of the day, in pixels, today only. */
  nowTop: number | undefined;
  /** Posts that the rows out of the hours stack, the same for every day of the week. */
  offHours: OffHoursCounts;
  /** Day and time it is while a post is held, which washes what has passed. */
  now: ZonedDateTime | undefined;
  /** What the place of the day under the post held does with it, if any. */
  dropSlot: DropSlot | undefined;
}

/**
 * A day of the week: its name for assistive technologies, its posts before 08:00, its hours with
 * their posts and the time it is today, then its posts after 19:00.
 */
function WeekGridDay({
  date,
  entries = [],
  isToday,
  selectedId,
  onSelect,
  nowTop,
  offHours,
  now,
  dropSlot,
  ...dragProps
}: WeekGridDayProps) {
  const isTarget = isTargetDay({ date, dropSlot });
  const pastHeight = getPastHeight({ date, now });
  /** Gives a row out of the hours its posts and its part in the drag. */
  const getRowProps = (row: OffHoursRow) => ({
    row,
    date,
    count: offHours[row],
    entries,
    selectedId,
    onSelect,
    isPast: isRowPast({ date, row, now }),
    dropKind: dropSlot?.row === row ? dropSlot.kind : undefined,
    ...dragProps,
  });
  return (
    <li
      aria-current={isToday ? 'date' : undefined}
      className={isTarget ? `${styles.day} ${styles.targetDay}` : styles.day}
    >
      <span className={visuallyHidden}>{formatDayLabel(date)}</span>
      <OffHoursCell {...getRowProps('before')} />
      <div
        data-drop-day={date}
        data-drop-row="hours"
        className={isTarget ? `${styles.dayHours} ${styles.targetHours}` : styles.dayHours}
      >
        {pastHeight > 0 && (
          <span
            aria-hidden="true"
            className={pastWash}
            style={{ height: `${String(pastHeight)}px` }}
          />
        )}
        <WeekGridEvents
          placed={placeDayEntries(entries)}
          selectedId={selectedId}
          onSelect={onSelect}
          {...dragProps}
        />
        {dropSlot?.row === 'hours' && (
          <DropOutline
            kind={dropSlot.kind}
            top={getSlotTop(dropSlot.time) + WEEK_EVENT_OFFSET_PX}
          />
        )}
        {nowTop !== undefined && (
          <span
            aria-hidden="true"
            className={styles.nowLine}
            style={{ top: `${String(nowTop)}px` }}
          />
        )}
      </div>
      <OffHoursCell {...getRowProps('after')} />
    </li>
  );
}
