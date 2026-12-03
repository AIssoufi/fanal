import { Icon } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { COMPOSE_LABEL, NAVIGATION_LABEL } from '../constants';
import type { NavigationItem } from '../types';
import { LEADING_TABS, TRAILING_TABS } from './constants';
import * as styles from './MobileTabBar.css';

/** Props of {@link MobileTabBar}. */
export interface MobileTabBarProps {
  /** Class added to the bar, to place it. */
  className?: string;
}

/**
 * Draws a tab of the bar.
 *
 * @param item The page the tab leads to.
 * @returns A router link, marked current by the router.
 */
function renderTab(item: NavigationItem) {
  return (
    <Link
      key={item.to}
      to={item.to}
      activeOptions={{ exact: item.exact ?? false }}
      className={styles.tab}
    >
      {item.icon && <Icon name={item.icon} />}
      {item.label}
    </Link>
  );
}

/**
 * Phone navigation, from the MobileTabBar mockup: four tabs around the link to the composer. The
 * "Menu" tab leads to the other pages.
 */
export function MobileTabBar({ className }: MobileTabBarProps) {
  return (
    <nav
      aria-label={NAVIGATION_LABEL}
      className={[styles.tabBar, className].filter(Boolean).join(' ')}
    >
      {LEADING_TABS.map(renderTab)}
      <Link to="/publier" aria-label={COMPOSE_LABEL} className={styles.compose}>
        <Icon name="plus" />
      </Link>
      {TRAILING_TABS.map(renderTab)}
    </nav>
  );
}
