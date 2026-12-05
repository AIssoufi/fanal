import { Outlet, useMatchRoute } from '@tanstack/react-router';
import { useMemo } from 'react';

import { useLogOut } from '../../features/auth/hooks/useLogOut/useLogOut';
import { SessionExpiredDialog } from '../../features/auth/SessionExpiredDialog/SessionExpiredDialog';
import * as styles from './AppLayout.css';
import { EDITOR_PATH } from './constants';
import { ConnectionBanner } from './ConnectionBanner/ConnectionBanner';
import { useCanReviewPosts } from '../../hooks/useCanReviewPosts/useCanReviewPosts';
import { useCanWritePosts } from '../../hooks/useCanWritePosts/useCanWritePosts';
import { useDraftCount } from './hooks/useDraftCount/useDraftCount';
import { usePendingReviewCount } from './hooks/usePendingReviewCount/usePendingReviewCount';
import { useSessionSummary } from './hooks/useSessionSummary/useSessionSummary';
import { MobileTabBar } from './MobileTabBar/MobileTabBar';
import { Sidebar } from './Sidebar/Sidebar';
import { TabletRail } from './TabletRail/TabletRail';

/**
 * Layout of the pages of a signed-in user: the navigation that fits the screen (sidebar, tablet
 * rail or tab bar), with the user and the workspace of the session, and the page of the current
 * route in the main landmark, under the banner of the network when it is lost or just back. The
 * sidebar and the rail count the drafts of the workspace once the API answers; the sidebar of an
 * admin also leads to the posts to review, with their count. The
 * three navigations share the name "Navigation principale"; the styles show one at a time. The
 * sidebar also signs the user out. The editor of a user who may write posts goes without the tab
 * bar, which would cover its own bar on a phone; a viewer keeps it, to leave the access denied
 * page of `/publier`.
 *
 * When the API refuses to renew the session, the session expired dialog opens over the page,
 * which stays as it was.
 */
export function AppLayout() {
  const summary = useSessionSummary();
  const draftCount = useDraftCount();
  const canReviewPosts = useCanReviewPosts();
  const pendingReviewCount = usePendingReviewCount();
  const session = useMemo(
    () => (summary ? { ...summary, draftCount, canReviewPosts, pendingReviewCount } : undefined),
    [summary, draftCount, canReviewPosts, pendingReviewCount],
  );
  const { logOut, isLoggingOut } = useLogOut();
  const matchRoute = useMatchRoute();
  const canWritePosts = useCanWritePosts();
  const isEditor = matchRoute({ to: EDITOR_PATH, fuzzy: true }) !== false;
  const hidesTabBar = isEditor && canWritePosts;

  return (
    <div className={styles.layout}>
      <div className={styles.sidebarSlot}>
        <Sidebar session={session} onLogOut={logOut} isLoggingOut={isLoggingOut} />
      </div>
      <div className={styles.railSlot}>
        <TabletRail session={session} />
      </div>
      <main className={styles.main}>
        <ConnectionBanner />
        <Outlet />
      </main>
      {!hidesTabBar && (
        <div className={styles.tabBarSlot}>
          <MobileTabBar />
        </div>
      )}
      <SessionExpiredDialog />
    </div>
  );
}
