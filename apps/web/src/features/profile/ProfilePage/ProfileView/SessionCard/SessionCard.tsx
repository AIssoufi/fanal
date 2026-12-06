import { Button, Card } from '@fanal/ui';

import { LOG_OUT_LABEL } from '../../../../auth/constants/messages';
import { DEMO_TEXTS } from '../../../../../constants/demo';
import { PROFILE_TEXTS } from '../../../constants/texts';
import { getDemoSessionLine, getSessionLine } from '../../../utils/session';
import * as styles from './SessionCard.css';

/** Props of {@link SessionCard}. */
export interface SessionCardProps {
  /** When the session of this tab started, in ISO 8601, or `null` when the API does not know. */
  startedAt?: string | null;
  /** Time zone of the user, which dates the start. Paris when missing. */
  timeZone?: string;
  /**
   * Current date, which leaves out the year of this year.
   *
   * @default new Date()
   */
  now?: Date;
  /** Signs the user out. Without it, the button does nothing. */
  onLogOut?: () => unknown;
  /** Whether a sign-out is on its way, which disables the button. */
  isLoggingOut?: boolean;
  /**
   * Whether the session belongs to Visiteur Démo: the card then tells the hour the visitor entered
   * the demo and that the reset of the night closes it, and its button « Quitter la démo ».
   *
   * @default false
   */
  isDemo?: boolean;
}

/**
 * "Session" card of the Profile mockup: since when the user is signed in on this computer, and the
 * button that signs out, outlined in the danger color. Without a start, the line is left out. For
 * Visiteur Démo, the card of the DemoProfile mockup: « Dans la démo depuis 14 h 32. La remise à
 * zéro de cette nuit fermera la session. » and « Quitter la démo ».
 */
export function SessionCard({
  startedAt,
  timeZone,
  now = new Date(),
  onLogOut,
  isLoggingOut = false,
  isDemo = false,
}: SessionCardProps) {
  const line = isDemo
    ? getDemoSessionLine({ startedAt, timeZone, now })
    : getSessionLine({ startedAt, timeZone, now });

  return (
    <Card title={PROFILE_TEXTS.sessionTitle}>
      {line && <p className={styles.text}>{line}</p>}
      <Button
        icon={isDemo ? undefined : 'logOut'}
        variant="dangerOutline"
        disabled={isLoggingOut}
        className={styles.logOut}
        onClick={() => void onLogOut?.()}
      >
        {isDemo ? DEMO_TEXTS.leave : LOG_OUT_LABEL}
      </Button>
    </Card>
  );
}
