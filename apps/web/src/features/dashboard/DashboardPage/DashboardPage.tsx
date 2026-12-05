import { Link } from '@tanstack/react-router';
import { useCallback, useRef } from 'react';

import { FigureCards } from '../../../components/FigureCards/FigureCards';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanManageTeam } from '../../../hooks/useCanManageTeam/useCanManageTeam';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useToast } from '../../../hooks/useToast/useToast';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { getToday } from '../../calendar/utils/days';
import { PENDING_TEXTS } from '../../review/constants/texts';
import { DASHBOARD_TEXTS } from '../constants/texts';
import { useUserFirstName } from '../hooks/useUserFirstName/useUserFirstName';
import { formatFullDate } from '../utils/dates';
import { formatGreeting } from '../utils/greeting';
import { getTodayPosts } from '../utils/posts';
import { AccountsCard } from './AccountsCard/AccountsCard';
import { CALENDAR_LINK_CLASS_NAME, NEW_POST_LINK_CLASS_NAME } from './constants';
import * as styles from './DashboardPage.css';
import { useDashboardAside } from './hooks/useDashboardAside/useDashboardAside';
import { useDashboardFigures } from './hooks/useDashboardFigures/useDashboardFigures';
import { useWeekPosts } from './hooks/useWeekPosts/useWeekPosts';
import { PendingCard } from './PendingCard/PendingCard';
import { TipCard } from './TipCard/TipCard';
import { TodayCard } from './TodayCard/TodayCard';
import { WeekCard } from './WeekCard/WeekCard';

/**
 * Dashboard, the home page, from the Dashboard mockup: the day it is for the user above « Bonjour
 * Camille », the links to the calendar and to a new post, then the four key figures of the
 * workspace, the posts still to go out today and those of the week ahead, and on the right the
 * posts to review, for an admin, the accounts to reconnect and a tip, each part once the API
 * answered. A viewer, who cannot write posts, has no link to a new post nor "Modifier". Once an
 * admin approves a post, a toast says « Publication validée » and the focus goes to the title,
 * since the post leaves the card.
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
  const aside = useDashboardAside({ today, timeZone });
  const canManageAccounts = useCanManageTeam();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { showToast } = useToast();
  const handleApproved = useCallback(() => {
    showToast({ message: PENDING_TEXTS.approved });
    titleRef.current?.focus();
  }, [showToast]);

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={formatFullDate(today)}
        title={formatGreeting(firstName)}
        titleRef={titleRef}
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
      <div className={styles.columns}>
        {weekPosts && (
          <div className={styles.posts}>
            <TodayCard posts={getTodayPosts({ posts: weekPosts, today })} canEdit={canWritePosts} />
            <WeekCard posts={weekPosts} />
          </div>
        )}
        <div className={styles.aside}>
          {aside.pendingPosts && (
            <PendingCard
              posts={aside.pendingPosts}
              timeZone={timeZone}
              now={now.getTime()}
              onApproved={handleApproved}
            />
          )}
          {aside.accounts && (
            <AccountsCard
              accounts={aside.accounts}
              now={now}
              timeZone={timeZone}
              canReconnect={canManageAccounts}
            />
          )}
          <TipCard text={aside.tip} />
        </div>
      </div>
    </div>
  );
}
