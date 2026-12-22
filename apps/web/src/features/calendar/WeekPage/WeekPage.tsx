import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useRef, useState } from 'react';

import { calendarQueryOptions } from '../../../api/calendar';
import type { PostResponse } from '../../../api/types';
import { PostPreview } from '../../../components/PostPreview/PostPreview';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useMediaQuery } from '../../../hooks/useMediaQuery/useMediaQuery';
import { useToast } from '../../../hooks/useToast/useToast';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { PHONE_MEDIA } from '../../../styles/media';
import { toZonedDateTime } from '../../../utils/timeZones';
import { CalendarHeader } from '../components/CalendarHeader/CalendarHeader';
import { HeldCard } from '../components/HeldCard/HeldCard';
import { HeldEvent } from '../components/HeldEvent/HeldEvent';
import { MoveAnnouncer } from '../components/MoveAnnouncer/MoveAnnouncer';
import { MoveDialog } from '../components/MoveDialog/MoveDialog';
import { UnscheduleDialog } from '../components/UnscheduleDialog/UnscheduleDialog';
import { WEEK_STEP } from '../constants/calendar';
import { DRAG_TEXTS, DRAG_TOASTS } from '../constants/drag';
import { MOVE_TOAST_GROUP } from '../constants/moveTexts';
import { CALENDAR_TEXTS } from '../constants/texts';
import { useDuplicatePost } from '../hooks/useDuplicatePost/useDuplicatePost';
import { useFocusMovedPost } from '../hooks/useFocusMovedPost/useFocusMovedPost';
import { useMoveOpening } from '../hooks/useMoveOpening/useMoveOpening';
import { usePendingMoves } from '../hooks/usePendingMoves/usePendingMoves';
import { canTakeFocus } from '../hooks/useSettledPost/utils';
import { useTurnedPage } from '../hooks/useTurnedPage/useTurnedPage';
import { useWeekDrag } from '../hooks/useWeekDrag/useWeekDrag';
import type { ArrowDirection } from '../types';
import { getToday } from '../utils/days';
import { applyMoves, type PostMove } from '../utils/drag';
import {
  canMovePost,
  getSelectedEntry,
  groupEntriesByDay,
  toCalendarEntries,
} from '../utils/entries';
import { getMoveRefusalText } from '../utils/move';
import { getMoveStates } from '../utils/moveStates';
import {
  formatWeekTitle,
  getWeekDays,
  getWeekPeriod,
  getWeekStart,
  shiftWeek,
} from '../utils/week';
import { getNowLine } from '../utils/weekLayout';
import { PostDetail } from './PostDetail/PostDetail';
import { WeekGrid } from './WeekGrid/WeekGrid';
import { WeekList } from './WeekList/WeekList';
import * as styles from './WeekPage.css';

/** Period asked while the week has none, which the query never sends. */
const NO_PERIOD = { from: '', to: '' };

/**
 * Week view of the calendar, from the CalendarWeek mockup: « Semaine du 30 novembre », the arrows
 * of the previous and next weeks around « Aujourd’hui », the switch to the month view and
 * « Nouvelle publication » for those who write; then the hours of the week with its posts and, on
 * their right, the detail of the post picked, with « Modifier » for those who may change it,
 * « Déplacer », which moves it to another date and shows the week of that date,
 * « Voir l’aperçu », which opens its full preview, and « Dupliquer » for those who write. An editor
 * who may not move an approved post takes it back to the drafts instead. A phone,
 * which has no mockup, shows the detail first, then the days of the week that have posts, one
 * under the other (`WeekList`).
 *
 * The week is that of `?jour=` in the address, or the current one on the clock of the user; the
 * post detailed is that of `?publication=`, or else the next one to go out. The page reads the
 * posts of the week with `GET /calendar` and keeps the previous week on screen while the next one
 * loads. A failed read opens the server error page, as every page does.
 *
 * On a tablet and a desktop, admins and editors drag a post to another day and another time with a
 * mouse, a pen or a long press, from the design package of 22 December 2026: the post shows at its new place at
 * once, while its date is being saved.
 */
export function WeekPage() {
  useDocumentTitle(PAGES.calendar.documentTitle);
  const { jour, publication } = useSearch({ from: '/app/calendrier' });
  const navigate = useNavigate();
  const timeZone = useUserTimeZone();
  const isPhone = useMediaQuery(PHONE_MEDIA);
  const hasSession = useHasSession();
  const canWrite = useCanWritePosts();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [detailedId, setDetailedId] = useState<string>();
  const gridRef = useRef<HTMLElement>(null);
  const { duplicate, isDuplicating } = useDuplicatePost();
  const now = new Date();
  const today = getToday({ now, timeZone });
  const {
    shownDay: day,
    turnTo,
    putBack,
    keep,
  } = useTurnedPage({ day: jour ?? today, getPageKey: getWeekStart });
  const days = getWeekDays(day);
  const period = getWeekPeriod({ day, timeZone });
  const { data, isPlaceholderData } = useQuery({
    ...calendarQueryOptions(period ?? NO_PERIOD),
    enabled: hasSession && period !== undefined,
    placeholderData: keepPreviousData,
  });
  const { showToast } = useToast();
  const { pendingMoves, movedId, saveMove } = usePendingMoves({
    onSettled: ({ post }, outcome) => {
      if (outcome.kind === 'past') {
        showToast({ group: MOVE_TOAST_GROUP, message: DRAG_TOASTS.pastTime });
      }
      // The post goes back to its place, and the focus follows it.
      if (outcome.kind !== 'moved' && canTakeFocus(post.id)) {
        settle({ postId: post.id });
      }
    },
  });
  const posts = applyMoves({ posts: data?.items ?? [], moves: pendingMoves, period });
  // While the next week loads, the posts of the previous one stay out of its days.
  const entries = toCalendarEntries({ posts, timeZone }).filter((entry) =>
    days.some(({ date }) => date === entry.date),
  );
  const zonedNow = toZonedDateTime({ value: now.toISOString(), timeZone });
  const selected = getSelectedEntry({
    entries,
    selectedId: publication,
    now: zonedNow,
  });
  const selectedPost = posts.find(({ id }) => id === selected?.id);
  const canEdit = canWrite && selected !== undefined && selected.status !== 'published';
  const isPreviewShown = isPreviewOpen && selectedPost !== undefined;
  const entriesByDay = groupEntriesByDay(entries);

  const { opening, openMove, openMoveOn, closeMove } = useMoveOpening(data?.items ?? []);
  const {
    opening: unscheduleOpening,
    openMove: openUnschedule,
    closeMove: closeUnschedule,
  } = useMoveOpening(data?.items ?? []);
  const { moveRef, focusOnceShown } = useFocusMovedPost(selected);

  /**
   * Shows the week of a post once moved, with its detail, and gives the focus back to « Déplacer ».
   *
   * @param post The post, at its new date.
   */
  const showMovedPost = (post: PostResponse) => {
    const moved = toZonedDateTime({ value: post.scheduled_at, timeZone });
    if (!moved) {
      return;
    }
    focusOnceShown({ id: post.id, ...moved });
    void navigate({
      to: '/calendrier',
      search: { vue: 'semaine', jour: moved.date, publication: post.id },
      // The same week stays the same entry of the history.
      replace: days.some(({ date }) => date === moved.date),
    });
  };

  /**
   * Gives the focus to « Déplacer » once the detail shows a post back in the drafts.
   *
   * @param post The post, a draft at the same date.
   */
  const focusDraft = (post: PostResponse) => {
    const planned = toZonedDateTime({ value: post.scheduled_at, timeZone });
    if (planned) {
      focusOnceShown({ id: post.id, ...planned, canMove: canMovePost(post) });
    }
  };

  const detail = (
    <PostDetail
      entry={selected}
      author={selectedPost?.author?.name}
      text={selectedPost?.body}
      canEdit={canEdit}
      canDuplicate={canWrite}
      isDuplicating={isDuplicating}
      onMove={() => {
        if (selected) {
          openMove(selected.id);
        }
      }}
      moveRef={moveRef}
      moveRefusal={getMoveRefusalText(selectedPost)}
      onUnschedule={() => {
        if (selected) {
          openUnschedule(selected.id);
        }
      }}
      onPreview={() => {
        setIsPreviewOpen(true);
      }}
      onDuplicate={() => {
        if (selectedPost) {
          duplicate(selectedPost);
        }
      }}
      isUpdating={isPlaceholderData}
    />
  );

  /**
   * Shows the week of a day, or the current week without one.
   *
   * @param nextDay A day of the week to show.
   */
  const showWeek = (nextDay: string | undefined) => {
    void navigate({
      to: '/calendrier',
      search: nextDay === undefined ? { vue: 'semaine' } : { vue: 'semaine', jour: nextDay },
    });
  };

  /**
   * Gives a day of the week before or after.
   *
   * @param arrow Arrow of the header.
   * @returns The day, `YYYY-MM-DD`, or `undefined` out of the calendar.
   */
  const getDayBeyond = (arrow: ArrowDirection) =>
    shiftWeek({ day, weeks: arrow === 'next' ? WEEK_STEP : -WEEK_STEP });

  /**
   * Saves a post dropped in the week shown, which becomes that of the address. The post detailed
   * when the drag started stays detailed when it is still in the week, rather than the next one to
   * go out, which the move may change.
   *
   * @param move The post and its new date.
   */
  const dropPost = (move: PostMove) => {
    const isWeekTurned = getWeekStart(day) !== getWeekStart(jour ?? today);
    const isDetailMoved = move.post.id === detailedId;
    const detail = isWeekTurned && !isDetailMoved ? undefined : detailedId;
    if (isWeekTurned) {
      keep((nextDay) =>
        navigate({
          to: '/calendrier',
          search: { vue: 'semaine', jour: nextDay, publication: detail },
        }),
      );
    } else {
      putBack();
      void navigate({
        to: '/calendrier',
        search: (last) => ({ ...last, publication: detail }),
        replace: true,
      });
    }
    saveMove(move);
  };

  const savingIds = new Set(pendingMoves.map(({ post }) => post.id));
  const {
    held,
    layerRef,
    cardRef,
    refusalRef,
    target,
    arrow,
    announcement,
    press,
    settle,
    heldLine,
  } = useWeekDrag({
    posts,
    entries,
    today,
    timeZone,
    savingIds,
    sideScrollRef: gridRef,
    onTurn: (turned) => {
      const nextDay = getDayBeyond(turned);
      if (nextDay !== undefined) {
        turnTo(nextDay);
      }
    },
    onPutBack: putBack,
    onDrop: dropPost,
    onTimeless: openMoveOn,
  });
  const layer = { isRefused: target?.kind === 'refused', layerRef, cardRef };

  return (
    <div className={styles.page}>
      <CalendarHeader
        title={formatWeekTitle(day)}
        view="semaine"
        onPrevious={() => {
          showWeek(getDayBeyond('previous'));
        }}
        onToday={() => {
          showWeek(undefined);
        }}
        onNext={() => {
          showWeek(getDayBeyond('next'));
        }}
        onViewChange={(view) => {
          const search = view === 'mois' ? { jour: day } : { vue: view, jour: day };
          void navigate({ to: '/calendrier', search });
        }}
        canWrite={canWrite}
        heldArrow={arrow}
      />
      <div className={styles.body}>
        {isPhone ? (
          <>
            {detail}
            <WeekList
              days={days}
              entriesByDay={entriesByDay}
              today={today}
              isUpdating={isPlaceholderData}
              onMove={openMove}
            />
          </>
        ) : (
          <>
            <WeekGrid
              days={days}
              entriesByDay={entriesByDay}
              today={today}
              selectedId={selected?.id}
              onSelect={(id) => {
                void navigate({
                  to: '/calendrier',
                  search: { vue: 'semaine', jour: day, publication: id },
                  replace: true,
                });
              }}
              nowLine={getNowLine({ now, timeZone, days })}
              isUpdating={isPlaceholderData}
              gridRef={gridRef}
              isHeld={held !== undefined}
              now={zonedNow}
              dropSlot={target}
              moveStates={getMoveStates({ heldId: held?.post.id, movedId, pendingMoves })}
              savingIds={savingIds}
              onPressPost={
                canWrite
                  ? (pressed) => {
                      setDetailedId(selected?.id);
                      press(pressed);
                    }
                  : undefined
              }
            />
            {detail}
          </>
        )}
      </div>
      {held?.isCompact === true ? (
        <HeldCard entry={held.entry} line={heldLine} {...layer} />
      ) : (
        <HeldEvent
          entry={held?.entry}
          place={held?.card}
          time={target?.time}
          compact
          refusal={DRAG_TEXTS.pastTime}
          refusalRef={refusalRef}
          {...layer}
        />
      )}
      <MoveAnnouncer message={announcement} />
      <MoveDialog opening={opening} onClose={closeMove} onMoved={showMovedPost} />
      <UnscheduleDialog
        opening={unscheduleOpening}
        onClose={closeUnschedule}
        onUnscheduled={focusDraft}
      />
      <PostPreview
        open={isPreviewShown}
        onClose={() => {
          setIsPreviewOpen(false);
        }}
        backLabel={CALENDAR_TEXTS.backToCalendar}
        post={selectedPost}
        date={selected?.date}
        time={selected?.time}
      />
    </div>
  );
}
