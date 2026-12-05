import { visuallyHidden } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { Avatar } from '../../../../components/Avatar/Avatar';
import { DASHBOARD_TEXTS } from '../../constants/texts';
import * as styles from './MenuLink.css';

/** Props of {@link MenuLink}. */
export interface MenuLinkProps {
  /** Full name of the user, whose initials the link shows; « Menu et profil » names it anyway. */
  name?: string;
  /** Class added to the link, to show it on a phone only. */
  className?: string;
}

/**
 * The initials of the user at the top right of the dashboard of a phone, from the MobileHome
 * mockup: a link named « Menu et profil » to the menu, whose avatar is decorative. The name is a
 * text out of sight rather than `aria-label`, which would hide the initials it shows (WCAG 2.5.3).
 */
export function MenuLink({ name, className }: MenuLinkProps) {
  const classNames = [styles.link, className].filter(Boolean).join(' ');
  return (
    <Link to="/menu" className={classNames}>
      <Avatar name={name} size="lg" />
      <span className={visuallyHidden}>{DASHBOARD_TEXTS.menuAndProfile}</span>
    </Link>
  );
}
