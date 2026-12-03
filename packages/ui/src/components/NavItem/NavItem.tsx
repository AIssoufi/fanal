import type { ComponentPropsWithRef } from 'react';

import { joinClassNames } from '../../utils/classNames';
import * as styles from './NavItem.css';
import { isDisplayableCount } from './utils';

/** Props of {@link NavItem}: its own, then those of the native `<a>`. */
export interface NavItemProps extends ComponentPropsWithRef<'a'> {
  /**
   * Marks the item as the current page (`aria-current="page"`). A router link can set
   * `aria-current` itself instead.
   *
   * @default false
   */
  current?: boolean;
  /** Number of items behind the link, such as drafts. Hidden unless a whole number from 0. */
  count?: number;
}

/**
 * Link of the sidebar navigation, with a `signal` dot when it is the current page and an
 * optional count on the right. It takes every anchor attribute and its ref, so a router can wrap
 * it (`createLink` of TanStack Router).
 */
export function NavItem({
  current = false,
  count,
  className,
  children,
  'aria-current': ariaCurrent,
  ...anchorProps
}: NavItemProps) {
  return (
    <a
      {...anchorProps}
      aria-current={current ? 'page' : ariaCurrent}
      className={joinClassNames([styles.item, className])}
    >
      {children}
      {/* The space keeps the accessible name readable ("Brouillons 4"); flex layout hides it. */}
      {isDisplayableCount(count) && (
        <>
          {' '}
          <span className={styles.count}>{count}</span>
        </>
      )}
    </a>
  );
}
