import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useState } from 'react';

import { calendarQueryOptions } from '../../../api/calendar';
import { PostPreview } from '../../../components/PostPreview/PostPreview';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useMediaQuery } from '../../../hooks/useMediaQuery/useMediaQuery';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { PHONE_MEDIA } from '../../../styles/media';
import { toZonedDateTime } from '../../../utils/timeZones';
import { CalendarHeader } from '../components/CalendarHeader/CalendarHeader';
import { WEEK_STEP } from '../constants/calendar';
import { CALENDAR_TEXTS } from '../constants/texts';
import { useDuplicatePost } from '../hooks/useDuplicatePost/useDuplicatePost';
import { getToday } from '../utils/days';
import { getSelectedEntry, groupEntriesByDay, toCalendarEntries } from '../utils/entries';
import { formatWeekTitle, getWeekDays, getWeekPeriod, shiftWeek } from '../utils/week';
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
 * « Voir l’aperçu », which opens its full preview, and « Dupliquer » for those who write. A phone,
 * which has no mockup, shows the detail first, then the days of the week that have posts, one
 * under the other (`WeekList`).
 *
 * The week is that of `?jour=` in the address, or the current one on the clock of the user; the
 * post detailed is that of `?publication=`, or else the next one to go out. The page reads the
 * posts of the week with `GET /calendar` and keeps the previous week on screen while the next one
 * loads. A failed read opens the server error page, as every page does.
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
  const { duplicate, isDuplicating } = useDuplicatePost();
  const now = new Date();
  const today = getToday({ now, timeZone });
  const day = jour ?? today;
  const days = getWeekDays(day);
  const period = getWeekPeriod({ day, timeZone });
  const { data, isPlaceholderData } = useQuery({
    ...calendarQueryOptions(period ?? NO_PERIOD),
    enabled: hasSession && period !== undefined,
    placeholderData: keepPreviousData,
  });
  const posts = data?.items ?? [];
  // While the next week loads, the posts of the previous one stay out of its days.
  const entries = toCalendarEntries({ posts, timeZone }).filter((entry) =>
    days.some(({ date }) => date === entry.date),
  );
  const selected = getSelectedEntry({
    entries,
    selectedId: publication,
    now: toZonedDateTime({ value: now.toISOString(), timeZone }),
  });
  const selectedPost = posts.find(({ id }) => id === selected?.id);
  const canEdit = canWrite && selected !== undefined && selected.status !== 'published';
  const isPreviewShown = isPreviewOpen && selectedPost !== undefined;
  const entriesByDay = groupEntriesByDay(entries);

  const detail = (
    <PostDetail
      entry={selected}
      author={selectedPost?.author?.name}
      text={selectedPost?.body}
      canEdit={canEdit}
      canDuplicate={canWrite}
      isDuplicating={isDuplicating}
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

  return (
    <div className={styles.page}>
      <CalendarHeader
        title={formatWeekTitle(day)}
        view="semaine"
        onPrevious={() => {
          showWeek(shiftWeek({ day, weeks: -WEEK_STEP }));
        }}
        onToday={() => {
          showWeek(undefined);
        }}
        onNext={() => {
          showWeek(shiftWeek({ day, weeks: WEEK_STEP }));
        }}
        onViewChange={(view) => {
          const search = view === 'mois' ? { jour: day } : { vue: view, jour: day };
          void navigate({ to: '/calendrier', search });
        }}
        canWrite={canWrite}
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
            />
            {detail}
          </>
        )}
      </div>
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
