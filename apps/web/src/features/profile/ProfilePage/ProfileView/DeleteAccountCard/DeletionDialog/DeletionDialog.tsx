import { Button, Dialog } from '@fanal/ui';
import { useId } from 'react';

import { phoneSheet } from '../../../../../../styles/dialogs.css';
import { DELETION_TEXTS } from '../../../../constants/deletion';
import type { DeletionSummary } from '../../../../types';
import { DeletionList } from './DeletionList/DeletionList';
import * as styles from './DeletionDialog.css';
import { ProofForm, type ProofFormProps } from './ProofForm/ProofForm';

/** Props of {@link DeletionDialog}: its own, then those of the proof. */
export interface DeletionDialogProps extends Omit<ProofFormProps, 'id'> {
  /** Whether the dialog is open. */
  isOpen: boolean;
  /** What the deletion removes and leaves. */
  summary: DeletionSummary;
  /** Closes the dialog without a change. */
  onClose: () => void;
}

/**
 * « Supprimer votre compte ? », from the DeleteAccount mockup: what goes, what stays, the proof,
 * then « Garder mon compte » and « Supprimer définitivement ». The second stays active before the
 * proof, to tell what is missing. While the deletion is on its way, nothing answers and the
 * dialog does not close. On a phone it rises from the bottom, with its buttons one under the
 * other (MobileDeleteAccount mockup).
 */
export function DeletionDialog({ isOpen, summary, onClose, ...proofProps }: DeletionDialogProps) {
  const formId = useId();
  const { isDeleting = false, isStartingGoogle = false } = proofProps;

  return (
    <Dialog
      open={isOpen}
      size="sm"
      className={phoneSheet}
      focusTitle
      dismissible={!isDeleting}
      onClose={onClose}
      title={DELETION_TEXTS.title}
      description={DELETION_TEXTS.description}
      actions={
        <>
          <Button disabled={isDeleting} className={styles.action} onClick={onClose}>
            {DELETION_TEXTS.keep}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="danger"
            isLoading={isDeleting}
            disabled={isStartingGoogle}
            className={styles.action}
          >
            {isDeleting ? DELETION_TEXTS.deleting : DELETION_TEXTS.confirm}
          </Button>
        </>
      }
    >
      <div className={styles.content}>
        <DeletionList title={DELETION_TEXTS.deletedTitle} lines={summary.deleted} />
        <DeletionList title={DELETION_TEXTS.keptTitle} lines={summary.kept} />
        <ProofForm id={formId} {...proofProps} />
      </div>
    </Dialog>
  );
}
