import { Button, Dialog } from '@fanal/ui';
import { useId } from 'react';

import { useFocusWhen } from '../../../../hooks/useFocusWhen/useFocusWhen';
import { INVITE_TEXTS } from '../../constants/texts';
import { formatWorkspaceLabel } from '../../utils/labels';
import { useInviteForm } from './hooks/useInviteForm/useInviteForm';
import { InviteFields } from './InviteFields/InviteFields';
import { SentStep } from './SentStep/SentStep';

/** Props of {@link InviteMemberDialog}. */
export interface InviteMemberDialogProps {
  /**
   * Whether the dialog is open. The caller sets it back to `false` in `onClose`, and mounts a new
   * dialog for the next invitation, so that it starts empty.
   *
   * @default false
   */
  open?: boolean;
  /** Name of the workspace, under the title. */
  workspaceName?: string;
  /**
   * Called to close the dialog: "Annuler", "Terminer", the close button or Escape, and an
   * invitation that the demo refuses, whose toast shows on the page.
   */
  onClose?: () => void;
}

/**
 * "Inviter un membre" dialog of the InviteMember mockup. Its form takes the address, the role and
 * the review of an editor; "Envoyer l’invitation" sends it. Once sent, the dialog becomes "C’est
 * envoyé", with "Inviter quelqu’un d’autre", which goes back to the form with an empty address,
 * and "Terminer". The new member joins the team only once they accept, so the team does not
 * change. The address takes the focus each time the form shows: on the opening, rather than the
 * close button that the native dialog would pick, and after "Inviter quelqu’un d’autre".
 */
export function InviteMemberDialog({
  open = false,
  workspaceName,
  onClose,
}: InviteMemberDialogProps) {
  const form = useInviteForm({ onLocked: onClose });
  const formId = useId();
  const { sent } = form;
  const isFormShown = open && sent === undefined;
  const emailRef = useFocusWhen<HTMLInputElement>(isFormShown);

  const actions = sent ? (
    <>
      <Button onClick={form.inviteAnother}>{INVITE_TEXTS.again}</Button>
      <Button variant="primary" onClick={onClose}>
        {INVITE_TEXTS.done}
      </Button>
    </>
  ) : (
    <>
      <Button onClick={onClose}>{INVITE_TEXTS.cancel}</Button>
      <Button variant="primary" type="submit" form={formId} disabled={form.isSending}>
        {INVITE_TEXTS.send}
      </Button>
    </>
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={sent ? INVITE_TEXTS.sentTitle : INVITE_TEXTS.title}
      description={formatWorkspaceLabel(workspaceName)}
      actions={actions}
    >
      {sent ? (
        <SentStep email={sent.email} role={sent.role} />
      ) : (
        <InviteFields
          id={formId}
          email={form.email}
          onEmailChange={form.setEmail}
          emailError={form.emailError}
          role={form.role}
          onRoleChange={form.setRole}
          requiresReview={form.requiresReview}
          onReviewChange={form.setRequiresReview}
          failure={form.failure}
          onSubmit={form.send}
          emailRef={emailRef}
        />
      )}
    </Dialog>
  );
}
