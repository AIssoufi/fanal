import { Button, Card } from '@fanal/ui';

import type { AccountDeletionOutcome } from '../../../../../router/types';
import { DELETION_TEXTS } from '../../../constants/deletion';
import { getDeletionSummary } from '../../../utils/deletion';
import * as styles from './DeleteAccountCard.css';
import { DeletionDialog } from './DeletionDialog/DeletionDialog';
import { useAccountDeletion } from './hooks/useAccountDeletion/useAccountDeletion';
import { OnlyAdminDialog } from './OnlyAdminDialog/OnlyAdminDialog';

/** Props of {@link DeleteAccountCard}. */
export interface DeleteAccountCardProps {
  /** Name of the user. */
  name: string;
  /** Address of the account. */
  email: string;
  /** Whether the account has a password; one without proves itself with Google alone. */
  hasPassword: boolean;
  /** Outcome of the proof with Google, from the address of the page: it opens the dialog again. */
  outcome?: AccountDeletionOutcome;
  /** Takes the outcome out of the address once it is read. */
  onOutcomeRead?: () => void;
}

/**
 * Card « Supprimer mon compte », the last of the profile (Profile and DeleteAccount mockups). Its
 * button reads what the deletion changes, then opens the confirmation, or tells the only admin
 * of a workspace with other members what to do first.
 */
export function DeleteAccountCard({
  name,
  email,
  hasPassword,
  outcome,
  onOutcomeRead,
}: DeleteAccountCardProps) {
  const {
    preview,
    openDialog,
    isReading,
    isDeleting,
    isConfirmed,
    isStartingGoogle,
    refusal,
    form,
    open,
    close,
    submit,
    confirmWithGoogle,
    openButtonRef,
    googleButtonRef,
    confirmedRef,
    refusalRef,
  } = useAccountDeletion({ email, hasPassword, outcome, onOutcomeRead });

  return (
    <Card title={DELETION_TEXTS.cardTitle}>
      <p className={styles.text}>{DELETION_TEXTS.cardText}</p>
      <Button
        ref={openButtonRef}
        icon="trash"
        variant="dangerOutline"
        aria-haspopup="dialog"
        isLoading={isReading}
        className={styles.open}
        onClick={open}
      >
        {DELETION_TEXTS.open}
      </Button>
      {preview !== undefined && (
        <>
          <DeletionDialog
            isOpen={openDialog === 'confirmation'}
            summary={getDeletionSummary({
              workspaceName: preview.workspace_name,
              otherMembers: preview.other_members,
              hasPassword,
            })}
            name={name}
            email={email}
            hasPassword={hasPassword}
            form={form}
            isConfirmed={isConfirmed}
            isDeleting={isDeleting}
            isStartingGoogle={isStartingGoogle}
            refusal={refusal}
            onSubmit={submit}
            onConfirmWithGoogle={confirmWithGoogle}
            onClose={close}
            googleButtonRef={googleButtonRef}
            confirmedRef={confirmedRef}
            refusalRef={refusalRef}
          />
          {/* After the confirmation: its title keeps the focus when it takes its place. */}
          <OnlyAdminDialog
            isOpen={openDialog === 'onlyAdmin'}
            workspaceName={preview.workspace_name}
            otherMembers={preview.other_members}
            onClose={close}
          />
        </>
      )}
    </Card>
  );
}
