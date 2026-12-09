import { Button } from '@fanal/ui';

import { useFocusOnMount } from '../../../../../../hooks/useFocusOnMount/useFocusOnMount';
import { PROFILE_TEXTS } from '../../../../constants/texts';
import * as styles from './PasswordSummary.css';

/** Props of {@link PasswordSummary}. */
export interface PasswordSummaryProps {
  /** When the password last changed, such as "Modifié pour la dernière fois il y a 3 mois.". */
  info?: string;
  /** Opens the form of a new password. Without it, the button does nothing. */
  onEdit?: () => unknown;
  /**
   * Text of the button, such as "Choisir un mot de passe" for an account without a password.
   *
   * @default PROFILE_TEXTS.editPassword
   */
  editLabel?: string;
  /**
   * Whether the button takes the focus when it shows, once the form it replaces closed, so that
   * the keyboard stays where the user was.
   *
   * @default false
   */
  focusOnMount?: boolean;
}

/**
 * Closed state of the "Mot de passe" card of the Profile mockup: when the password last changed,
 * and the button that opens the form of a new password. Without info, the line is left out.
 */
export function PasswordSummary({
  info,
  onEdit,
  editLabel = PROFILE_TEXTS.editPassword,
  focusOnMount = false,
}: PasswordSummaryProps) {
  const editRef = useFocusOnMount<HTMLButtonElement>(focusOnMount);

  return (
    <div className={styles.summary}>
      {info && <p className={styles.info}>{info}</p>}
      <Button ref={editRef} className={styles.edit} onClick={() => void onEdit?.()}>
        {editLabel}
      </Button>
    </div>
  );
}
