import { Icon, LogoMark, visuallyHidden } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { Avatar } from '../../Avatar/Avatar';
import { COMPOSE_LABEL, NAVIGATION_LABEL } from '../constants';
import type { SessionSummary } from '../types';
import { getProfileLabel, isName, keepAllowedItems } from '../utils';
import { RAIL_ITEMS } from './constants';
import * as styles from './TabletRail.css';

/** Props of {@link TabletRail}. */
export interface TabletRailProps {
  /**
   * Signed-in user, whose initials lead to the profile, and who has the posts to review when they
   * approve posts. Without a name, the link to the profile is left out.
   */
  session?: SessionSummary;
  /** Class added to the rail, to place it. */
  className?: string;
}

/**
 * Tablet navigation, from the TabletRail mockup: the logo, the link to the composer, the main
 * pages as icons with a short label, the posts to review for an admin, and the initials of the
 * user leading to the profile. That link is named by a text out of sight, « Mon profil, Camille
 * Roux », rather than by `aria-label`, which would hide the initials it shows (WCAG 2.5.3).
 */
export function TabletRail({ session, className }: TabletRailProps) {
  const userName = session?.userName;

  return (
    <nav
      aria-label={NAVIGATION_LABEL}
      className={[styles.rail, className].filter(Boolean).join(' ')}
    >
      <LogoMark tone="nav" className={styles.logo} />
      <Link to="/publier" aria-label={COMPOSE_LABEL} className={styles.compose}>
        <Icon name="plus" />
      </Link>
      {keepAllowedItems({ items: RAIL_ITEMS, session }).map((item) => (
        <Link
          key={item.to}
          to={item.to}
          activeOptions={{ exact: item.exact ?? false }}
          className={styles.item}
        >
          {item.icon && <Icon name={item.icon} />}
          {item.label}
        </Link>
      ))}
      {isName(userName) && (
        <Link to="/profil" className={styles.profile}>
          <Avatar name={userName} size="lg" />
          <span className={visuallyHidden}>{getProfileLabel(userName)}</span>
        </Link>
      )}
    </nav>
  );
}
