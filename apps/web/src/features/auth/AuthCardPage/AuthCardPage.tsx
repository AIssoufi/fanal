import { LogoMark } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import * as styles from './AuthCardPage.css';
import { AUTH_CARD_TEXTS } from './constants';
import type { AuthCardWidth } from './types';
import { getAuthCardWidth } from './utils';

/** Props of {@link AuthCardPage}. */
export interface AuthCardPageProps {
  /**
   * Width of the card: `wide` (480 px) for the sign-up, `narrow` (440 px) for the password reset.
   * An unknown width renders the wide card.
   *
   * @default 'wide'
   */
  width?: AuthCardWidth;
  /** Content of the card, such as the title and the form of the page. */
  children?: ReactNode;
  /** What goes under the card, such as the legal links of the Signup mockup. */
  footer?: ReactNode;
}

/**
 * Page without navigation of the Signup and ForgotPassword mockups: the lantern and the word
 * Fanal, a link back to the sign-in, above a white card on the ground, then what goes under it. Use it for the pages of
 * the account that are not the sign-in, whose brand panel is its own. Must be rendered inside a
 * router, for its link.
 *
 * @example
 * <AuthCardPage width="narrow">
 *   <h1>Mot de passe oublié</h1>
 * </AuthCardPage>
 */
export function AuthCardPage({ width, children, footer }: AuthCardPageProps) {
  return (
    <div className={styles.page}>
      <Link to="/connexion" aria-label={AUTH_CARD_TEXTS.brandLabel} className={styles.brand}>
        <LogoMark />
        Fanal
      </Link>
      <div className={styles.card({ width: getAuthCardWidth(width) })}>{children}</div>
      {footer}
    </div>
  );
}
