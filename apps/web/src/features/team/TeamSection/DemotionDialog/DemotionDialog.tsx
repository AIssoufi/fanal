import { Button, Dialog } from '@fanal/ui';

import type { Role } from '../../../../api/types';
import { phoneSheet } from '../../../../styles/dialogs.css';
import { ROLE_CHANGE_TEXTS } from '../../constants/texts';
import { formatBecomeRole, formatDemotionDescription } from '../../utils/roleChange';
import * as styles from './DemotionDialog.css';

/** Props of {@link DemotionDialog}. */
export interface DemotionDialogProps {
  /** Role that the admin chose for themselves; the dialog is open while there is one. */
  role?: Role;
  /** Keeps the role and closes the dialog. */
  onCancel?: () => void;
  /** Gives the admin the chosen role. */
  onConfirm?: () => void;
}

/**
 * « Ne plus être administrateur ? », from the TeamRoles mockup: the only change of role that asks
 * for a confirmation, since the admin who leaves their role loses this page. It tells what they
 * will no longer do, with « Annuler », the safe choice, then « Devenir rédacteur » or « Devenir
 * lecteur » in the danger colors. On a phone, it rises from the bottom of the screen, as the
 * MobileTeamRoles mockup draws it.
 */
export function DemotionDialog({ role, onCancel, onConfirm }: DemotionDialogProps) {
  return (
    <Dialog
      open={role !== undefined}
      alert
      size="sm"
      className={phoneSheet}
      onClose={onCancel}
      title={ROLE_CHANGE_TEXTS.demotionTitle}
      description={formatDemotionDescription(role)}
      actions={
        <>
          <Button onClick={onCancel}>{ROLE_CHANGE_TEXTS.cancel}</Button>
          <Button className={styles.confirm} onClick={onConfirm}>
            {formatBecomeRole(role)}
          </Button>
        </>
      }
    />
  );
}
