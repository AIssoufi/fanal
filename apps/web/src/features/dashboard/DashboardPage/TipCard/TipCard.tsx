import { Card } from '@fanal/ui';

import { DASHBOARD_TEXTS } from '../../constants/texts';
import * as styles from './TipCard.css';

/** Props of {@link TipCard}. */
export interface TipCardProps {
  /** The tip, such as « Aucune publication n’est prévue le week-end du 12 décembre. … ». */
  text?: string;
  /** Class added to the card, to place it in the page. */
  className?: string;
}

/**
 * « Conseil » of the Dashboard mockup: a tip in the dark card of the navigation, under its title
 * in the signal color. Renders nothing without a tip.
 */
export function TipCard({ text = '', className }: TipCardProps) {
  if (text.trim() === '') {
    return null;
  }
  return (
    <Card tone="nav" className={[styles.card, className].filter(Boolean).join(' ')}>
      <h2 className={styles.title}>{DASHBOARD_TEXTS.tipTitle}</h2>
      <p className={styles.text}>{text}</p>
    </Card>
  );
}
