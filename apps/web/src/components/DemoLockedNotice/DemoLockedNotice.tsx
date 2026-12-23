import { Icon } from '@fanal/ui';
import type { ReactNode } from 'react';

import * as styles from './DemoLockedNotice.css';

/** Props of {@link DemoLockedNotice}. */
export interface DemoLockedNoticeProps {
  /**
   * Whether the notice is outlined, on the background of the page. By default it takes the color
   * of the page, inside a card.
   *
   * @default false
   */
  outlined?: boolean;
  /** Sentence that tells what the demo keeps as it is. */
  children?: ReactNode;
}

/**
 * Notice of the DemoRoles mockup: a padlock and the sentence that tells why the demo offers no way
 * to change what follows, such as the roles of the team. Visitors of the demo share one account,
 * so a change would lock the others out.
 */
export function DemoLockedNotice({ outlined = false, children }: DemoLockedNoticeProps) {
  return (
    <div className={styles.notice({ outlined })}>
      <Icon name="lock" className={styles.icon} />
      <p className={styles.text}>{children}</p>
    </div>
  );
}
