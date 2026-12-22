import { IconButton } from '@fanal/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { useId } from 'react';

import { calendarQueryOptions } from '../../../api/calendar';
import type { PostResponse } from '../../../api/types';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useFocusRequest } from '../../../hooks/useFocusRequest/useFocusRequest';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { toZonedDateTime } from '../../../utils/timeZones';
import { DayEntries } from '../components/DayEntries/DayEntries';
import { MoveDialog } from '../components/MoveDialog/MoveDialog';
import { WEEK_STEP } from '../constants/calendar';
import { CALENDAR_TEXTS } from '../constants/texts';
import { useMoveOpening } from '../hooks/useMoveOpening/useMoveOpening';
import { getToday } from '../utils/days';
import { groupEntriesByDay, toCalendarEntries } from '../utils/entries';
import { formatMonthTitle } from '../utils/month';
import { formatSelectedDayTitle } from '../utils/selectedDay';
import { getWeekDays, getWeekPeriod, shiftWeek } from '../utils/week';
import { SCHEDULE_LINK_CLASS_NAME } from './constants';
import * as styles from './PhoneCalendar.css';
import { WeekStrip } from './WeekStrip/WeekStrip';

/** Period asked while the week has none, which the query never sends. */
const NO_PERIOD = { from: '', to: '' };

/**
 * Calendar of a phone, from the MobileCalendar mockup: the month of the day chosen with the arrows
 * of the weeks, the seven days of its week to choose one, then the posts of the day chosen, each
 * a link to its week with « Déplacer » when the user may move it, or « Rien de prévu ce jour-là » with « Programmer une publication » for
 * those who write.
 *
 * The day chosen is that of `?jour=`, or today; choosing a day replaces it in the history, while
 * an arrow goes to the Monday of the week before or after. The page reads the posts of the week
 * with `GET /calendar`, keeps the week on screen while the next one loads, and shows every post,
 * without filter.
 */
export function PhoneCalendar() {
  useDocumentTitle(PAGES.calendar.documentTitle);
  const { jour } = useSearch({ from: '/app/calendrier' });
  const navigate = useNavigate();
  const timeZone = useUserTimeZone();
  const hasSession = useHasSession();
  const canWrite = useCanWritePosts();
  const titleId = useId();
  const today = getToday({ now: new Date(), timeZone });
  const day = jour ?? today;
  const days = getWeekDays(day);
  const period = getWeekPeriod({ day, timeZone });
  const { data, isPlaceholderData } = useQuery({
    ...calendarQueryOptions(period ?? NO_PERIOD),
    enabled: hasSession && period !== undefined,
    placeholderData: keepPreviousData,
  });
  const entriesByDay = groupEntriesByDay(toCalendarEntries({ posts: data?.items ?? [], timeZone }));
  // The strip draws the days of its week only: the days of a week still on screen while the next
  // one loads get no dot.
  const daysWithPosts = new Set(entriesByDay.keys());
  const dayEntries = entriesByDay.get(day) ?? [];
  const { opening, openMove, closeMove } = useMoveOpening(data?.items ?? []);
  const { ref: dayTitleRef, requestFocus } = useFocusRequest<HTMLHeadingElement>();

  /**
   * Shows a week some weeks away, from its Monday.
   *
   * @param weeks Weeks to move by, negative to go back.
   */
  const showWeek = (weeks: number) => {
    const monday = shiftWeek({ day, weeks });
    void navigate({ to: '/calendrier', search: monday === undefined ? {} : { jour: monday } });
  };

  /**
   * Chooses a day of the week, in place of the day before in the history.
   *
   * @param nextDay The day chosen, `YYYY-MM-DD`.
   */
  const selectDay = (nextDay: string) => {
    void navigate({ to: '/calendrier', search: { jour: nextDay }, replace: true });
  };

  /**
   * Gives the focus to the title of the day once a post left it, since its « Déplacer » goes away.
   *
   * @param post The post, at its new date.
   */
  const focusDayLeft = (post: PostResponse) => {
    const moved = toZonedDateTime({ value: post.scheduled_at, timeZone });
    if (moved?.date !== day) {
      requestFocus();
    }
  };

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleRow}>
          <h1 tabIndex={-1} className={styles.title}>
            {formatMonthTitle(day)}
          </h1>
          <div className={styles.arrows}>
            <IconButton
              label={CALENDAR_TEXTS.previousWeek}
              icon="chevronLeft"
              onClick={() => {
                showWeek(-WEEK_STEP);
              }}
            />
            <IconButton
              label={CALENDAR_TEXTS.nextWeek}
              icon="chevronRight"
              onClick={() => {
                showWeek(WEEK_STEP);
              }}
            />
          </div>
        </div>
        <WeekStrip
          days={days}
          today={today}
          selected={day}
          daysWithPosts={daysWithPosts}
          onSelect={selectDay}
        />
      </header>
      <section aria-labelledby={titleId} aria-busy={isPlaceholderData} className={styles.day}>
        <h2 ref={dayTitleRef} id={titleId} tabIndex={-1} className={styles.dayTitle}>
          {formatSelectedDayTitle({ day, today })}
        </h2>
        {dayEntries.length > 0 ? (
          <DayEntries entries={dayEntries} onMove={openMove} />
        ) : (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>{CALENDAR_TEXTS.nothingPlanned}</p>
            {canWrite && (
              <Link to="/publier" className={SCHEDULE_LINK_CLASS_NAME}>
                {CALENDAR_TEXTS.schedulePost}
              </Link>
            )}
          </div>
        )}
      </section>
      <MoveDialog opening={opening} onClose={closeMove} onMoved={focusDayLeft} />
    </div>
  );
}
