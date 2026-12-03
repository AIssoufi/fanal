import { buttonRecipe, Icon, LogoMark, NavItem } from '@fanal/ui';
import { createLink, Link } from '@tanstack/react-router';

import { COMPOSE_LABEL, NAVIGATION_LABEL } from '../constants';
import type { SessionSummary } from '../types';
import { PRODUCT_NAME, SIDEBAR_ITEMS } from './constants';
import * as styles from './Sidebar.css';
import { WorkspaceCard } from './WorkspaceCard/WorkspaceCard';

/** Entry of the sidebar as a router link, marked current by the router (`aria-current`). */
const NavItemLink = createLink(NavItem);

/** Class of the link to the composer: the signal button, as wide as the column. */
const COMPOSE_CLASS_NAME = `${buttonRecipe({ variant: 'signal' })} ${styles.compose}`;

/** Props of {@link Sidebar}. */
export interface SidebarProps {
  /** User, workspace and counts to show. Without them, the counts and the card are left out. */
  session?: SessionSummary;
  /** Class added to the sidebar, to place it. */
  className?: string;
}

/**
 * Desktop navigation, from the Sidebar mockup: the logo, the link to the composer, the main
 * pages with their counts, and the card of the workspace and of the profile at the bottom.
 */
export function Sidebar({ session, className }: SidebarProps) {
  return (
    <nav
      aria-label={NAVIGATION_LABEL}
      className={[styles.sidebar, className].filter(Boolean).join(' ')}
    >
      <div className={styles.brand}>
        <LogoMark tone="nav" />
        <span className={styles.wordmark}>{PRODUCT_NAME}</span>
      </div>
      <Link to="/publier" className={COMPOSE_CLASS_NAME}>
        <Icon name="plus" className={styles.composeIcon} />
        {COMPOSE_LABEL}
      </Link>
      <ul className={styles.list}>
        {SIDEBAR_ITEMS.map((item) => (
          <li key={item.to}>
            <NavItemLink
              to={item.to}
              activeOptions={{ exact: item.exact ?? false }}
              count={item.countKey && session?.[item.countKey]}
            >
              {item.label}
            </NavItemLink>
          </li>
        ))}
      </ul>
      <WorkspaceCard session={session} />
    </nav>
  );
}
