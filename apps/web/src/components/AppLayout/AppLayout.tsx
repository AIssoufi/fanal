import { Outlet } from '@tanstack/react-router';

import * as styles from './AppLayout.css';
import { ConnectionBanner } from './ConnectionBanner/ConnectionBanner';
import { MobileTabBar } from './MobileTabBar/MobileTabBar';
import { Sidebar } from './Sidebar/Sidebar';
import { TabletRail } from './TabletRail/TabletRail';
import type { SessionSummary } from './types';

/** Props of {@link AppLayout}. */
export interface AppLayoutProps {
  /** User, workspace and counts that the navigation shows. */
  session?: SessionSummary;
}

/**
 * Layout of the pages of a signed-in user: the navigation that fits the screen (sidebar, tablet
 * rail or tab bar) and the page of the current route in the main landmark, under the banner of
 * the network when it is lost or just back. The three navigations share the name "Navigation
 * principale"; the styles show one at a time.
 */
export function AppLayout({ session }: AppLayoutProps) {
  return (
    <div className={styles.layout}>
      <div className={styles.sidebarSlot}>
        <Sidebar session={session} />
      </div>
      <div className={styles.railSlot}>
        <TabletRail session={session} />
      </div>
      <main className={styles.main}>
        <ConnectionBanner />
        <Outlet />
      </main>
      <div className={styles.tabBarSlot}>
        <MobileTabBar />
      </div>
    </div>
  );
}
