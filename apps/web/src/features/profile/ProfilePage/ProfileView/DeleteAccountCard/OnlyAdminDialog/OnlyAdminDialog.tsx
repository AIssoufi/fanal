import { buttonRecipe, Dialog } from '@fanal/ui';
import { Link } from '@tanstack/react-router';

import { phoneSheet } from '../../../../../../styles/dialogs.css';
import { DELETION_TEXTS } from '../../../../constants/deletion';
import { getOnlyAdminLines } from '../../../../utils/deletion';
import * as styles from './OnlyAdminDialog.css';

/** Class of « Ouvrir Comptes et équipe », drawn as the primary button of the kit. */
const LINK_CLASS_NAME = `${buttonRecipe({ variant: 'primary' })} ${styles.link}`;

/** Props of {@link OnlyAdminDialog}. */
export interface OnlyAdminDialogProps {
  /** Whether the dialog is open. */
  isOpen: boolean;
  /** Name of the workspace that would be left without an admin. */
  workspaceName: string;
  /** How many other members the workspace has. */
  otherMembers: number;
  /** Closes the dialog. */
  onClose: () => void;
}

/**
 * « Nommez d’abord un autre administrateur », from the DeleteAccount mockup: the only admin of a
 * workspace with other members gives the role to one of them before deleting their account. It
 * opens in place of the confirmation, and leads to « Comptes et équipe ».
 */
export function OnlyAdminDialog({
  isOpen,
  workspaceName,
  otherMembers,
  onClose,
}: OnlyAdminDialogProps) {
  return (
    <Dialog
      open={isOpen}
      size="sm"
      className={phoneSheet}
      focusTitle
      onClose={onClose}
      title={DELETION_TEXTS.onlyAdminTitle}
      actions={
        <Link to="/comptes" className={LINK_CLASS_NAME}>
          {DELETION_TEXTS.openTeam}
        </Link>
      }
    >
      <div className={styles.lines}>
        {getOnlyAdminLines({ workspaceName, otherMembers }).map((line) => (
          <p key={line} className={styles.line}>
            {line}
          </p>
        ))}
      </div>
    </Dialog>
  );
}
