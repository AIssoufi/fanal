import { getRoleLabel } from '../../utils/roles';
import * as styles from './RolePill.css';

/** Props of {@link RolePill}. */
export interface RolePillProps {
  /** Role from the API or the session, of any type; an unknown one renders nothing. */
  role?: unknown;
  /** Class added to the pill, to place it. */
  className?: string;
}

/**
 * Role of a member in a pill, « Administrateur », « Rédacteur » or « Lecteur », from the team of
 * the Accounts mockup and the card « Votre accès à la démo » of the DemoProfile mockup: on the
 * accent tint for an admin, on the sunken grey for the others. Renders nothing for an unknown
 * role.
 */
export function RolePill({ role, className }: RolePillProps) {
  const label = getRoleLabel(role);
  if (label === '') {
    return null;
  }
  const classNames = [styles.rolePill({ admin: role === 'admin' }), className];
  return <span className={classNames.filter(Boolean).join(' ')}>{label}</span>;
}
