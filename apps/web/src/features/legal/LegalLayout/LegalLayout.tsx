import { buttonRecipe, LogoMark } from '@fanal/ui';
import { Link, Outlet } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { MEMBER_WAY, VISITOR_WAY } from './constants';
import * as styles from './LegalLayout.css';

/** Class of the button of the top bar, a secondary button. */
const BAR_BUTTON_CLASS_NAME = `${buttonRecipe({ variant: 'secondary' })} ${styles.barButton}`;

/** Props of {@link LegalLayout}. */
export interface LegalLayoutProps {
  /** Content of the page; the page of the current route by default. */
  children?: ReactNode;
}

/**
 * Layout of the legal pages, public, from the LegalNotice, Privacy and MobileLegal mockups: a
 * white top bar with the logo and « Se connecter », which lead to the sign-in, above the page in
 * the main landmark. A member whose session is open in the tab, as when they come from their
 * profile, reads « Retour à l’application » instead, and both lead to the dashboard.
 */
export function LegalLayout({ children = <Outlet /> }: LegalLayoutProps) {
  const hasSession = useHasSession();
  const way = hasSession ? MEMBER_WAY : VISITOR_WAY;

  return (
    <div className={styles.layout}>
      <header className={styles.bar}>
        <Link to={way.to} aria-label={way.brandLabel} className={styles.brand}>
          <LogoMark />
          Fanal
        </Link>
        <Link to={way.to} className={BAR_BUTTON_CLASS_NAME}>
          {way.button}
        </Link>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
