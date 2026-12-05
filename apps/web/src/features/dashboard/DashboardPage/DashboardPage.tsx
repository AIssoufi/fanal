import { Link } from '@tanstack/react-router';

import { FigureCards } from '../../../components/FigureCards/FigureCards';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { getToday } from '../../calendar/utils/days';
import { DASHBOARD_TEXTS } from '../constants/texts';
import { useUserFirstName } from '../hooks/useUserFirstName/useUserFirstName';
import { formatFullDate } from '../utils/dates';
import { formatGreeting } from '../utils/greeting';
import { getTodayPosts } from '../utils/posts';
import { CALENDAR_LINK_CLASS_NAME, NEW_POST_LINK_CLASS_NAME } from './constants';
import * as styles from './DashboardPage.css';
import { useDashboardFigures } from './hooks/useDashboardFigures/useDashboardFigures';
import { useWeekPosts } from './hooks/useWeekPosts/useWeekPosts';
import { TodayCard } from './TodayCard/TodayCard';
import { WeekCard } from './WeekCard/WeekCard';

/**
 * Dashboard, the home page, from the Dashboard mockup: the day it is for the user above « Bonjour
 * Camille », the links to the calendar and to a new post, then the four key figures of the
 * workspace, the posts still to go out today and those of the week ahead, each part once the API
 * answered. A viewer, who cannot write posts, has no link to a new post nor "Modifier".
 */
export function DashboardPage() {
  useDocumentTitle(PAGES.dashboard.documentTitle);
  const timeZone = useUserTimeZone();
  const now = new Date();
  const today = getToday({ now, timeZone });
  const firstName = useUserFirstName();
  const canWritePosts = useCanWritePosts();
  const figures = useDashboardFigures({ today, timeZone, now });
  const weekPosts = useWeekPosts({ today, timeZone });

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={formatFullDate(today)}
        title={formatGreeting(firstName)}
        actions={
          <>
            <Link to="/calendrier" className={CALENDAR_LINK_CLASS_NAME}>
              {DASHBOARD_TEXTS.seeCalendar}
            </Link>
            {canWritePosts && (
              <Link to="/publier" className={NEW_POST_LINK_CLASS_NAME}>
                {DASHBOARD_TEXTS.newPost}
              </Link>
            )}
          </>
        }
      />
      <FigureCards figures={figures} />
      {weekPosts && (
        <div className={styles.columns}>
          <div className={styles.posts}>
            <TodayCard posts={getTodayPosts({ posts: weekPosts, today })} canEdit={canWritePosts} />
            <WeekCard posts={weekPosts} />
          </div>
        </div>
      )}
    </div>
  );
}
