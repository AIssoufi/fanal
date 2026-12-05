import { Link } from '@tanstack/react-router';
import { useCallback, useRef } from 'react';

import { FigureCards } from '../../../components/FigureCards/FigureCards';
import { PageHeader } from '../../../components/PageHeader/PageHeader';
import { useCanManageTeam } from '../../../hooks/useCanManageTeam/useCanManageTeam';
import { useCanWritePosts } from '../../../hooks/useCanWritePosts/useCanWritePosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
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
import { DashboardLoading } from './DashboardLoading/DashboardLoading';
import * as styles from './DashboardPage.css';
import { useDashboardAside } from './hooks/useDashboardAside/useDashboardAside';
import { useDashboardFigures } from './hooks/useDashboardFigures/useDashboardFigures';
import { useSlowLoading } from './hooks/useSlowLoading/useSlowLoading';
import { useWeekPosts } from './hooks/useWeekPosts/useWeekPosts';
import * as layout from './layout.css';
import { LoadingStatus } from './LoadingStatus/LoadingStatus';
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
 *
 * Until the figures and the posts of the week arrive, skeletons stand in their place and
 * « Chargement des données… » in place of the links, from the DashboardLoading mockup; after 10
 * seconds, « Réessayer » reads the page again and sends the focus to the title.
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
  const hasSession = useHasSession();
  const isLoading = hasSession && (figures === undefined || weekPosts === undefined);
  const { isSlow, retry } = useSlowLoading({ isLoading });
  const aside = useDashboardAside({ today, timeZone });
  const canManageAccounts = useCanManageTeam();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { showToast } = useToast();
  const handleApproved = useCallback(() => {
    showToast({ message: PENDING_TEXTS.approved });
    titleRef.current?.focus();
  }, [showToast]);
  const handleRetry = useCallback(() => {
    retry();
    titleRef.current?.focus();
  }, [retry]);

  return (
    <div className={styles.page} aria-busy={isLoading}>
      <PageHeader
        eyebrow={formatFullDate(today)}
        title={formatGreeting(firstName)}
        titleRef={titleRef}
        actions={
          isLoading ? (
            <LoadingStatus isSlow={isSlow} onRetry={handleRetry} />
          ) : (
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
          )
        }
      />
      {isLoading ? (
        <DashboardLoading />
      ) : (
        <>
          <FigureCards figures={figures} />
          <div className={layout.columns}>
            {weekPosts && (
              <div className={layout.posts}>
                <TodayCard
                  posts={getTodayPosts({ posts: weekPosts, today })}
                  canEdit={canWritePosts}
                />
                <WeekCard posts={weekPosts} />
              </div>
            )}
            <div className={layout.aside}>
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
        </>
      )}
    </div>
  );
}
