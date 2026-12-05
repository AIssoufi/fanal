import { Card } from '@fanal/ui';

import { DASHBOARD_TEXTS } from '../../constants/texts';
import * as styles from './TipCard.css';

/** Props of {@link TipCard}. */
export interface TipCardProps {
  /** The tip, such as « Aucune publication n’est prévue le week-end du 12 décembre. … ». */
  text?: string;
}

/**
 * « Conseil » of the Dashboard mockup: a tip in the dark card of the navigation, under its title
 * in the signal color. Renders nothing without a tip.
 */
export function TipCard({ text = '' }: TipCardProps) {
  if (text.trim() === '') {
    return null;
  }
  return (
    <Card tone="nav" className={styles.card}>
      <h2 className={styles.title}>{DASHBOARD_TEXTS.tipTitle}</h2>
      <p className={styles.text}>{text}</p>
    </Card>
  );
}
