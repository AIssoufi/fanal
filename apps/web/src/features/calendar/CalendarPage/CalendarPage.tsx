import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { calendarQueryOptions } from '../../../api/calendar';
import type { PostResponse } from '../../../api/types';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useFocusRequest } from '../../../hooks/useFocusRequest/useFocusRequest';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useMediaQuery } from '../../../hooks/useMediaQuery/useMediaQuery';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { TABLET_ONLY_MEDIA } from '../../../styles/media';
import { toZonedDateTime } from '../../../utils/timeZones';
import { CalendarHeader } from '../components/CalendarHeader/CalendarHeader';
import { HeldCard } from '../components/HeldCard/HeldCard';
import { HeldEvent } from '../components/HeldEvent/HeldEvent';
import { HeldRow } from '../components/HeldRow/HeldRow';
import { MoveAnnouncer } from '../components/MoveAnnouncer/MoveAnnouncer';
import { MoveDialog } from '../components/MoveDialog/MoveDialog';
import { MONTH_STEP } from '../constants/calendar';
import { DRAG_TOASTS } from '../constants/drag';
import { useHiddenNetworks } from '../hooks/useHiddenNetworks/useHiddenNetworks';
import { useMonthDrag } from '../hooks/useMonthDrag/useMonthDrag';
import { canTakeFocus } from '../hooks/useSettledPost/utils';
import { useMoveOpening } from '../hooks/useMoveOpening/useMoveOpening';
import { usePendingMoves } from '../hooks/usePendingMoves/usePendingMoves';
import { useTurnedPage } from '../hooks/useTurnedPage/useTurnedPage';
import { applyMoves } from '../utils/drag';
import {
  countEntries,
  getUpcomingEntries,
  groupEntriesByDay,
  keepVisibleNetworks,
  toCalendarEntries,
} from '../utils/entries';
import type { ArrowDirection } from '../types';
import { getToday } from '../utils/days';
import { getMoveStates } from '../utils/moveStates';
import {
  formatMonthTitle,
  getMonthGrid,
  getMonthPeriod,
  getMonthStart,
  shiftMonth,
} from '../utils/month';
import { formatSelectedDayTitle } from '../utils/selectedDay';
import * as styles from './CalendarPage.css';
import { DayPanel } from './DayPanel/DayPanel';
import { MonthGrid } from './MonthGrid/MonthGrid';
import { MonthSummary } from './MonthSummary/MonthSummary';
import { NetworkFilters } from './NetworkFilters/NetworkFilters';
import { TabletMonth } from './TabletMonth/TabletMonth';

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
 *
 * Admins and editors drag a post to another day, from the design package of 22 December 2026: with a
 * mouse, a pen or a long press, from its day on a desktop, from the panel of the day chosen on a
 * tablet. The post shows at its new day at once, while its date is being saved.
 *
 * On a tablet, the page follows the TabletCalendar mockup: a shorter header, then the month, whose
 * days are buttons that choose one, and under it the posts of the day chosen, that of `?jour=`
 * or today, each with « Déplacer » when the user may move it. It has no network filter, so it shows every post, and no counters.
 */
export function CalendarPage() {
  useDocumentTitle(PAGES.calendar.documentTitle);
  const { jour } = useSearch({ from: '/app/calendrier' });
  const navigate = useNavigate();
  const timeZone = useUserTimeZone();
  const hasSession = useHasSession();
  const canWrite = useCanWritePosts();
  const { hidden, toggle } = useHiddenNetworks();
  const isTablet = useMediaQuery(TABLET_ONLY_MEDIA);
  const today = getToday({ now: new Date(), timeZone });
  const {
    shownDay: day,
    turnTo,
    putBack,
    keep,
  } = useTurnedPage({ day: jour ?? today, getPageKey: getMonthStart });
  const period = getMonthPeriod({ day, timeZone });
  const { data, isPlaceholderData } = useQuery({
    ...calendarQueryOptions(period ?? NO_PERIOD),
    enabled: hasSession && period !== undefined,
    placeholderData: keepPreviousData,
  });
  const { ref: dayTitleRef, requestFocus } = useFocusRequest<HTMLHeadingElement>();
  const { opening, openMove, openMoveOn, closeMove } = useMoveOpening(data?.items ?? []);
  const { pendingMoves, movedId, saveMove } = usePendingMoves({
    onSettled: (move, outcome) => {
      if (outcome.kind === 'past') {
        const aimed = toZonedDateTime({ value: move.scheduledAt, timeZone });
        openMoveOn({ post: move.post, aimedDate: aimed?.date ?? today });
      }
      // The post goes back to its day, and the focus follows it, from the title of the day too.
      const isOnDayTitle = document.activeElement === dayTitleRef.current;
      const canFocusPost = isOnDayTitle || canTakeFocus(move.post.id);
      if (outcome.kind !== 'moved' && canFocusPost) {
        settle({ postId: move.post.id });
      }
    },
  });
  const posts = applyMoves({ posts: data?.items ?? [], moves: pendingMoves, period });
  const allEntries = toCalendarEntries({ posts, timeZone });
  const entries = keepVisibleNetworks({ entries: allEntries, hidden });
  const allEntriesByDay = groupEntriesByDay(allEntries);
  /**
   * Shows the month of a day, or the current month without one.
   *
   * @param nextDay A day of the month to show.
   */
  const showMonth = (nextDay: string | undefined) => {
    void navigate({ to: '/calendrier', search: nextDay === undefined ? {} : { jour: nextDay } });
  };

  /**
   * Gives a day of the month before or after.
   *
   * @param arrow Arrow of the header.
   * @returns The day, `YYYY-MM-DD`, or `undefined` out of the calendar.
   */
  const getDayBeyond = (arrow: ArrowDirection) =>
    shiftMonth({ day, months: arrow === 'next' ? MONTH_STEP : -MONTH_STEP });

  /**
   * Shows the month before or after under the post held.
   *
   * @param turned Arrow of the header.
   */
  const turnMonth = (turned: ArrowDirection) => {
    const nextDay = getDayBeyond(turned);
    if (nextDay !== undefined) {
      turnTo(nextDay);
    }
  };

  const days = getMonthGrid(day);
  const savingIds = new Set(pendingMoves.map(({ post }) => post.id));
  const {
    held,
    layerRef,
    cardRef,
    target: dropDay,
    heldLine,
    arrow,
    announcement,
    press,
    settle,
  } = useMonthDrag({
    posts,
    // A tablet has no network filter: every post of the day may be held.
    entries: isTablet ? allEntries : entries,
    days,
    today,
    timeZone,
    savingIds,
    onTurn: isTablet ? undefined : turnMonth,
    otherMonthToast: isTablet ? DRAG_TOASTS.otherMonthTablet : undefined,
    onPutBack: putBack,
    onDrop: (move) => {
      keep((nextDay) => navigate({ to: '/calendrier', search: { jour: nextDay } }));
      saveMove(move);
      if (isTablet) {
        // The post left the panel, and its line in the month is no link.
        requestFocus();
      }
    },
    onTimePast: openMoveOn,
  });
  const moveStates = getMoveStates({ heldId: held?.post.id, movedId, pendingMoves });
  const layer = { isRefused: dropDay?.kind === 'refused', layerRef, cardRef };
  const isHeldByTouch = held?.isTouch === true;

  /**
   * Chooses a day of the month on a tablet, in place of the day before in the history.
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
      <CalendarHeader
        title={formatMonthTitle(day)}
        view="mois"
        onPrevious={() => {
          showMonth(getDayBeyond('previous'));
        }}
        onToday={() => {
          showMonth(undefined);
        }}
        onNext={() => {
          showMonth(getDayBeyond('next'));
        }}
        onViewChange={(view) => {
          void navigate({ to: '/calendrier', search: { vue: view, jour: day } });
        }}
        canWrite={canWrite}
        isCompact={isTablet}
        heldArrow={arrow}
      />
      {isTablet ? (
        <>
          <TabletMonth
            days={days}
            entriesByDay={allEntriesByDay}
            today={today}
            selected={day}
            onSelect={selectDay}
            isUpdating={isPlaceholderData}
            heldDate={held?.origin.date}
            dropDay={dropDay}
            moveStates={moveStates}
          />
          <DayPanel
            title={formatSelectedDayTitle({ day, today })}
            entries={allEntriesByDay.get(day)}
            onMove={openMove}
            titleRef={dayTitleRef}
            moveStates={moveStates}
            savingIds={savingIds}
            onPressPost={canWrite ? press : undefined}
          />
          {!isHeldByTouch && <HeldRow entry={held?.entry} place={held?.card} {...layer} />}
          <MoveDialog opening={opening} onClose={closeMove} onMoved={focusDayLeft} />
        </>
      ) : (
        <>
          <NetworkFilters hidden={hidden} onToggle={toggle} />
          <div className={styles.body}>
            <MonthGrid
              days={days}
              entriesByDay={groupEntriesByDay(entries)}
              today={today}
              isUpdating={isPlaceholderData}
              heldDate={held?.origin.date}
              dropDay={dropDay}
              moveStates={moveStates}
              savingIds={savingIds}
              onPressPost={canWrite ? press : undefined}
            />
            <MonthSummary
              counts={countEntries(entries)}
              upcoming={getUpcomingEntries({ entries, today })}
            />
          </div>
          {!isHeldByTouch && <HeldEvent entry={held?.entry} place={held?.card} {...layer} />}
          <MoveDialog
            opening={opening}
            onClose={closeMove}
            onMoved={({ id }) => {
              settle({ postId: id });
            }}
          />
        </>
      )}
      {isHeldByTouch && <HeldCard entry={held.entry} line={heldLine} {...layer} />}
      <MoveAnnouncer message={announcement} />
    </div>
  );
}
