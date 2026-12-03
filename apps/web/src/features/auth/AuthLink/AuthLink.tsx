import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import * as styles from './AuthLink.css';
import type { AuthPath } from './types';

/** Props of {@link AuthLink}. */
export interface AuthLinkProps {
  /**
   * Page the link opens.
   *
   * @default '/connexion'
   */
  to?: AuthPath;
  /** Text of the link. */
  children?: ReactNode;
}

/**
 * Text link between the pages without navigation, such as "Créer un compte" or "Mot de passe
 * oublié ?", in the link style of the Login and Signup mockups.
 */
export function AuthLink({ to = '/connexion', children }: AuthLinkProps) {
  return (
    <Link to={to} className={styles.link}>
      {children}
    </Link>
  );
}
