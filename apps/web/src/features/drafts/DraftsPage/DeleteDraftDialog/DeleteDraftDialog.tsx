import { Button, Dialog, Icon } from '@fanal/ui';

import type { PostResponse } from '../../../../api/types';
import { DRAFTS_TEXTS } from '../../constants/texts';
import { formatDeleteTitle } from '../../utils/labels';
import * as styles from './DeleteDraftDialog.css';

/** Props of {@link DeleteDraftDialog}. */
export interface DeleteDraftDialogProps {
  /** Draft to delete; the dialog is open while there is one. */
  draft?: PostResponse;
  /** Keeps the draft and closes the dialog. */
  onKeep?: () => void;
  /** Deletes the draft. */
  onConfirm?: () => void;
  /**
   * Whether the deletion is on its way: both buttons wait for it.
   *
   * @default false
   */
  isDeleting?: boolean;
}

/**
 * Confirmation of the deletion of a draft, from the DeleteDraft mockup: an alert dialog, named
 * after the draft, that tells the deletion is for the whole team and final, with "Garder le
 * brouillon", the safe choice, then "Supprimer".
 */
export function DeleteDraftDialog({
  draft,
  onKeep,
  onConfirm,
  isDeleting = false,
}: DeleteDraftDialogProps) {
  return (
    <Dialog
      open={draft !== undefined}
      alert
      size="sm"
      onClose={onKeep}
      title={draft ? formatDeleteTitle(draft) : DRAFTS_TEXTS.deleteUntitledTitle}
      description={DRAFTS_TEXTS.deleteDescription}
      icon={
        <span className={styles.mark}>
          <Icon name="trash" />
        </span>
      }
      actions={
        <>
          <Button onClick={onKeep} disabled={isDeleting}>
            {DRAFTS_TEXTS.keepDraft}
          </Button>
          <Button className={styles.confirm} onClick={onConfirm} disabled={isDeleting}>
            {DRAFTS_TEXTS.delete}
          </Button>
        </>
      }
    />
  );
}
