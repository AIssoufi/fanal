import { Icon, LogoMark } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { Avatar } from '../../Avatar/Avatar';
import { COMPOSE_LABEL, NAVIGATION_LABEL } from '../constants';
import type { SessionSummary } from '../types';
import { getProfileLabel, isName } from '../utils';
import { RAIL_ITEMS } from './constants';
import * as styles from './TabletRail.css';

/** Props of {@link TabletRail}. */
export interface TabletRailProps {
  /** Signed-in user, whose initials lead to the profile. Without a name, that link is left out. */
  session?: SessionSummary;
  /** Class added to the rail, to place it. */
  className?: string;
}

/**
 * Tablet navigation, from the TabletRail mockup: the logo, the link to the composer, the main
 * pages as icons with a short label, and the initials of the user leading to the profile.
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
      {RAIL_ITEMS.map((item) => (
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
        <Link to="/profil" aria-label={getProfileLabel(userName)} className={styles.profile}>
          <Avatar name={userName} size="lg" />
        </Link>
      )}
    </nav>
  );
}
