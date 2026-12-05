import { buttonRecipe, LogoMark } from '@fanal/ui';
import { Link, Outlet } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { LEGAL_TEXTS } from '../constants/texts';
import * as styles from './LegalLayout.css';

/** Class of « Se connecter », a secondary button. */
const LOG_IN_CLASS_NAME = `${buttonRecipe({ variant: 'secondary' })} ${styles.logIn}`;

/** Props of {@link LegalLayout}. */
export interface LegalLayoutProps {
  /** Content of the page; the page of the current route by default. */
  children?: ReactNode;
}

/**
 * Layout of the legal pages, public and without a session, from the LegalNotice, Privacy and
 * MobileLegal mockups: a white top bar with the logo, which leads to the sign-in, and « Se
 * connecter », above the page in the main landmark.
 */
export function LegalLayout({ children = <Outlet /> }: LegalLayoutProps) {
  return (
    <div className={styles.layout}>
      <header className={styles.bar}>
        <Link to="/connexion" aria-label={LEGAL_TEXTS.brandLabel} className={styles.brand}>
          <LogoMark />
          Fanal
        </Link>
        <Link to="/connexion" className={LOG_IN_CLASS_NAME}>
          {LEGAL_TEXTS.logIn}
        </Link>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
