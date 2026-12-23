import { Card, Icon } from '@fanal/ui';
import type { ReactNode } from 'react';

import * as styles from './DemoLockedCard.css';

/** Props of {@link DemoLockedCard}. */
export interface DemoLockedCardProps {
  /** Title of the card; on a phone, only screen readers have it. */
  title: string;
  /** Sentence that tells why the account of the demo cannot do it. */
  children: ReactNode;
}

/**
 * Card of the profile that Visiteur Démo cannot use, from the DemoProfile mockup: a lock and a
 * sentence in place of the control. On a phone, a smaller box shows the sentence alone (MobileDemo
 * mockup).
 */
export function DemoLockedCard({ title, children }: DemoLockedCardProps) {
  return (
    <Card className={styles.card}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.row}>
        <Icon name="lock" className={styles.icon} />
        <p className={styles.text}>{children}</p>
      </div>
    </Card>
  );
}
