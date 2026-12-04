import { Button, IconButton, SegmentedControl } from '@fanal/ui';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';

import { calendarQueryOptions } from '../../../api/calendar';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { CALENDAR_TEXTS } from '../constants/texts';
import { useHiddenNetworks } from '../hooks/useHiddenNetworks/useHiddenNetworks';
import {
  countEntries,
  getUpcomingEntries,
  groupEntriesByDay,
  keepVisibleNetworks,
  toCalendarEntries,
} from '../utils/entries';
import {
  formatMonthTitle,
  getMonthGrid,
  getMonthPeriod,
  getToday,
  shiftMonth,
} from '../utils/month';
import * as styles from './CalendarPage.css';
import { MONTH_STEP, NEW_POST_CLASS_NAME, VIEW_OPTIONS } from './constants';
import { MonthGrid } from './MonthGrid/MonthGrid';
import { MonthSummary } from './MonthSummary/MonthSummary';
import { NetworkFilters } from './NetworkFilters/NetworkFilters';

/** Period asked while the month has none, which the query never sends. */
const NO_PERIOD = { from: '', to: '' };

/**
 * Month view of the calendar, from the Calendar mockup: the month and its year, the arrows of the
 * previous and next months around « Aujourd’hui », the switch to the week view, « Nouvelle
 * publication » for those who write, the network filters, then the grid of the month and, on its
 * right, its counters and « À venir ».
 *
 * The month is that of `?jour=` in the address, or the current one on the clock of the user. The
 * page reads the posts of the month with `GET /calendar`, keeps the previous month on screen
 * while the next one loads, and filters the networks without asking the API again. A failed read
 * opens the server error page, as every page does.
 */
export function CalendarPage() {
  useDocumentTitle(PAGES.calendar.documentTitle);
  const { jour } = useSearch({ from: '/app/calendrier' });
  const navigate = useNavigate();
  const timeZone = useUserTimeZone();
  const hasSession = useHasSession();
  const canWrite = useCanWritePosts();
  const { hidden, toggle } = useHiddenNetworks();
  const today = getToday({ now: new Date(), timeZone });
  const day = jour ?? today;
  const period = getMonthPeriod({ day, timeZone });
  const { data, isPlaceholderData } = useQuery({
    ...calendarQueryOptions(period ?? NO_PERIOD),
    enabled: hasSession && period !== undefined,
    placeholderData: keepPreviousData,
  });
  const entries = keepVisibleNetworks({
    entries: toCalendarEntries({ posts: data?.items ?? [], timeZone }),
    hidden,
  });

  /**
   * Shows the month of a day, or the current month without one.
   *
   * @param nextDay A day of the month to show.
   */
  const showMonth = (nextDay: string | undefined) => {
    void navigate({ to: '/calendrier', search: nextDay === undefined ? {} : { jour: nextDay } });
  };

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={CALENDAR_TEXTS.eyebrow}
        title={formatMonthTitle(day)}
        actions={
          <>
            <div className={styles.navigation}>
              <IconButton
                label={CALENDAR_TEXTS.previousMonth}
                icon="chevronLeft"
                variant="outlined"
                onClick={() => {
                  showMonth(shiftMonth({ day, months: -MONTH_STEP }));
                }}
              />
              <Button
                onClick={() => {
                  showMonth(undefined);
                }}
              >
                {CALENDAR_TEXTS.today}
              </Button>
              <IconButton
                label={CALENDAR_TEXTS.nextMonth}
                icon="chevronRight"
                variant="outlined"
                onClick={() => {
                  showMonth(shiftMonth({ day, months: MONTH_STEP }));
                }}
              />
            </div>
            <SegmentedControl
              label={CALENDAR_TEXTS.views}
              options={VIEW_OPTIONS}
              value="mois"
              onChange={(view) => {
                void navigate({ to: '/calendrier', search: { vue: view, jour: day } });
              }}
            />
            {canWrite && (
              <Link to="/publier" className={NEW_POST_CLASS_NAME}>
                {CALENDAR_TEXTS.newPost}
              </Link>
            )}
          </>
        }
      />
      <NetworkFilters hidden={hidden} onToggle={toggle} />
      <div className={styles.body}>
        <MonthGrid
          days={getMonthGrid(day)}
          entriesByDay={groupEntriesByDay(entries)}
          today={today}
          isUpdating={isPlaceholderData}
        />
        <MonthSummary
          counts={countEntries(entries)}
          upcoming={getUpcomingEntries({ entries, today })}
        />
      </div>
    </div>
  );
}
