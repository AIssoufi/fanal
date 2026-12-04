import { Button, Card } from '@fanal/ui';

import { LOG_OUT_LABEL } from '../../../../auth/constants/messages';
import { PROFILE_TEXTS } from '../../../constants/texts';
import { formatSessionStart } from '../../../utils/dates';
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
}

/**
 * "Session" card of the Profile mockup: since when the user is signed in on this computer, and the
 * button that signs out, outlined in the danger color. Without a start, the line is left out.
 */
export function SessionCard({
  startedAt,
  timeZone,
  now = new Date(),
  onLogOut,
  isLoggingOut = false,
}: SessionCardProps) {
  const start = formatSessionStart({ startedAt, timeZone, now });

  return (
    <Card title={PROFILE_TEXTS.sessionTitle}>
      {start && <p className={styles.text}>{`${PROFILE_TEXTS.sessionStart} ${start}.`}</p>}
      <Button
        icon="logOut"
        disabled={isLoggingOut}
        className={styles.logOut}
        onClick={() => void onLogOut?.()}
      >
        {LOG_OUT_LABEL}
      </Button>
    </Card>
  );
}
