import { Outlet } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import * as styles from './PublicLayout.css';

/** Props of {@link PublicLayout}. */
export interface PublicLayoutProps {
  /** Content of the page; the page of the current route by default. */
  children?: ReactNode;
}

/**
 * Layout of the pages without navigation, such as the sign-in page: the page alone in the main
 * landmark.
 */
export function PublicLayout({ children = <Outlet /> }: PublicLayoutProps) {
  return <main className={styles.layout}>{children}</main>;
}
