import { Icon, type IconName } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { isName } from '../../utils';
import * as styles from './SectionLink.css';
import type { SectionPath } from './types';

/** Props of {@link SectionLink}. */
export interface SectionLinkProps {
  /** Page the section leads to; the link stays out without one. */
  to?: SectionPath;
  /** Text of the section, such as « Brouillons »; the link stays out without one. */
  label?: string;
  /** Icon before the text. */
  icon?: IconName;
  /** Number on the right, such as the drafts; none by default. */
  count?: number;
  /** Badge on the right, in the danger colors, such as « 1 alerte »; none by default. */
  alert?: string;
}

/**
 * Section of the menu, from the MobileMenu mockup: an icon, the text, and on the right a number
 * or a badge, which its accessible name reads too (« Brouillons 4 »). Renders nothing without a
 * page or a text.
 */
export function SectionLink({ to, label, icon, count, alert }: SectionLinkProps) {
  if (to === undefined || !isName(label)) {
    return null;
  }
  const hasCount = count !== undefined && Number.isInteger(count) && count >= 0;
  const hasAlert = isName(alert);

  return (
    <Link to={to} className={styles.link}>
      {icon && <Icon name={icon} className={styles.icon} />}
      <span className={styles.label}>{label}</span>
      {hasCount && (
        <>
          {' '}
          <span className={styles.count}>{count}</span>
        </>
      )}
      {hasAlert && (
        <>
          {' '}
          <span className={styles.alert}>{alert}</span>
        </>
      )}
    </Link>
  );
}
