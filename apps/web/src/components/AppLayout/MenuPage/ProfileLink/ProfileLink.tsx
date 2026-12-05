import { Icon } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { Avatar } from '../../../Avatar/Avatar';
import { isName } from '../../utils';
import * as styles from './ProfileLink.css';

/** Props of {@link ProfileLink}. */
export interface ProfileLinkProps {
  /** Full name of the signed-in user; the card stays out without one. */
  userName?: string;
  /** Line under the name, « Maison Lumen · Administrateur »; none by default. */
  meta?: string;
}

/**
 * Card of the signed-in user at the top of the menu, from the MobileMenu mockup: their initials,
 * their name and the line of their workspace and role, on the dark navigation color, as a link to
 * the profile. Renders nothing without a name.
 */
export function ProfileLink({ userName, meta }: ProfileLinkProps) {
  if (!isName(userName)) {
    return null;
  }
  const hasMeta = isName(meta);

  return (
    <Link to="/profil" className={styles.link}>
      <Avatar name={userName} size="lg" />
      <span className={styles.texts}>
        <span className={styles.name}>{userName.trim()}</span>
        {hasMeta && (
          <>
            {' '}
            <span className={styles.meta}>{meta.trim()}</span>
          </>
        )}
      </span>
      <Icon name="chevronRight" className={styles.chevron} />
    </Link>
  );
}
