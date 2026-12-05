import { Button, Icon } from '@fanal/ui';

import { ALONE_TEXTS, TEAM_TEXTS } from '../../constants/texts';
import * as styles from './AloneState.css';

/** Props of {@link AloneState}. */
export interface AloneStateProps {
  /** Opens the invitation dialog, from « Inviter un membre ». */
  onInvite?: () => void;
}

/**
 * Empty state of the team of an admin alone in it, from the TeamRoles mockup: a mark of two
 * people, « Vous êtes seul dans l’équipe », a sentence and « Inviter un membre », under the row of
 * the admin.
 */
export function AloneState({ onInvite }: AloneStateProps) {
  return (
    <div className={styles.alone}>
      <span className={styles.mark} aria-hidden="true">
        <Icon name="users" className={styles.icon} />
      </span>
      <p className={styles.title}>{ALONE_TEXTS.title}</p>
      <p className={styles.description}>{ALONE_TEXTS.description}</p>
      <Button variant="primary" onClick={() => onInvite?.()}>
        {TEAM_TEXTS.invite}
      </Button>
    </div>
  );
}
