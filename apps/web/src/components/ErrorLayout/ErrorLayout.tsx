import { LogoMark } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import * as styles from './ErrorLayout.css';

/** Props of {@link ErrorLayout}. */
export interface ErrorLayoutProps {
  /** Content of the page, centered in the main landmark. */
  children?: ReactNode;
  /**
   * Whether Fanal does not answer. The lantern is then unlit and the brand is plain text: the
   * app is not there to lead anywhere, and the page may show outside the router. Otherwise the
   * brand links to the dashboard.
   * @default false
   */
  isServiceDown?: boolean;
}

/**
 * Layout of the error pages (page not found, server error): the Fanal brand on top, without the
 * navigation, and the page content centered below.
 */
export function ErrorLayout({ children, isServiceDown = false }: ErrorLayoutProps) {
  const brandContent = (
    <>
      <LogoMark lit={!isServiceDown} />
      Fanal
    </>
  );

  return (
    <div className={styles.layout}>
      {isServiceDown ? (
        <div className={styles.brand}>{brandContent}</div>
      ) : (
        <Link to="/" aria-label="Fanal, tableau de bord" className={styles.brand}>
          {brandContent}
        </Link>
      )}
      <main className={styles.main}>{children}</main>
    </div>
  );
}
