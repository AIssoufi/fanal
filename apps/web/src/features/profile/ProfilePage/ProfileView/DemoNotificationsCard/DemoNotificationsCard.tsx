import { Card } from '@fanal/ui';

import { DEMO_PROFILE_TEXTS } from '../../../constants/texts';
import * as styles from './DemoNotificationsCard.css';

/**
 * Card « Notifications par e-mail » of Visiteur Démo, from the DemoProfile mockup: no e-mail leaves
 * the demo, whose addresses are fictitious, so the card holds a sentence in place of the choices.
 */
export function DemoNotificationsCard() {
  return (
    <Card title={DEMO_PROFILE_TEXTS.notificationsTitle}>
      <p className={styles.text}>{DEMO_PROFILE_TEXTS.notifications}</p>
    </Card>
  );
}
