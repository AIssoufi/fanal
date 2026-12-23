import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';

import { inviteMember } from '../../../../../../api/team';
import type { InvitationResponse, Role } from '../../../../../../api/types';
import { useDemoLockToast } from '../../../../../../hooks/useDemoLockToast/useDemoLockToast';
import { isCompleteEmail } from '../../../../../auth/utils/rules';
import { DEFAULT_INVITE_REVIEW, DEFAULT_INVITE_ROLE } from '../../../../constants/roles';
import { INVITE_ISSUE_MESSAGES } from '../../../../constants/texts';
import {
  getEmailError,
  type InviteIssue,
  toInvitationRequest,
  toInviteIssue,
} from '../../../../utils/invitation';

/** Parameters of {@link useInviteForm}. */
export interface UseInviteFormParams {
  /** Called when the demo refuses the invitation, to close the dialog: a toast tells why. */
  onLocked?: () => void;
}

/** What {@link useInviteForm} gives to the invitation dialog. */
export interface InviteForm {
  /** Address as typed. */
  email: string;
  /** Changes the address, which clears the refusal of the previous one. */
  setEmail: (email: string) => void;
  /** Role picked. */
  role: Role;
  /** Picks a role. */
  setRole: (role: Role) => void;
  /** Whether the review box is ticked. */
  requiresReview: boolean;
  /** Ticks or unticks the review box. */
  setRequiresReview: (requiresReview: boolean) => void;
  /** Message under the address: incomplete, or refused by the API. */
  emailError: string | undefined;
  /** Message of a failure to try again, above the buttons. */
  failure: string | undefined;
  /** Invitation sent, once the API took it: the dialog then shows its sent step. */
  sent: InvitationResponse | undefined;
  /** Whether the invitation is on its way. */
  isSending: boolean;
  /**
   * Sends the invitation, unless the address is incomplete.
   *
   * @returns Whether it left: `false` when the address is incomplete, to move the focus there.
   */
  send: () => boolean;
  /** Goes back to the form for another invitation, with an empty address and the same role. */
  inviteAnother: () => void;
}

/**
 * State of the "Inviter un membre" dialog of the InviteMember mockup: the address, the role, the
 * review of an editor, then the invitation sent. As in the mockup, an incomplete address is
 * refused only once the user tries to send it, then until it is complete. A refusal of the API
 * shows under the address; a failure, above the buttons, since the page behind the dialog is
 * inert. The refusal of the demo shows in a toast instead, once `onLocked` closed the dialog.
 *
 * @param params What to do when the demo refuses the invitation.
 * @returns The values of the form, its messages and its actions.
 */
export function useInviteForm({ onLocked }: UseInviteFormParams = {}): InviteForm {
  const showDemoLock = useDemoLockToast();
  const [email, setEmailValue] = useState('');
  const [role, setRole] = useState<Role>(DEFAULT_INVITE_ROLE);
  const [requiresReview, setRequiresReview] = useState(DEFAULT_INVITE_REVIEW);
  const [hasTried, setHasTried] = useState(false);
  const [issue, setIssue] = useState<InviteIssue>();
  const [sent, setSent] = useState<InvitationResponse>();

  const { mutate, isPending } = useMutation({
    mutationFn: inviteMember,
    onSuccess: (invitation) => {
      setSent(invitation);
      setHasTried(false);
    },
    onError: (error) => {
      if (showDemoLock(error)) {
        onLocked?.();
        return;
      }
      setIssue(toInviteIssue(error));
    },
  });

  const isIncomplete = hasTried && !isCompleteEmail(email);
  const emailError = getEmailError(isIncomplete ? 'invalidEmail' : issue);

  function setEmail(value: string): void {
    setEmailValue(value);
    setIssue(undefined);
  }

  function send(): boolean {
    setHasTried(true);
    setIssue(undefined);
    if (!isCompleteEmail(email)) {
      return false;
    }
    mutate(toInvitationRequest({ email, role, requiresReview }));
    return true;
  }

  function inviteAnother(): void {
    setSent(undefined);
    setEmailValue('');
    setHasTried(false);
    setIssue(undefined);
  }

  return {
    email,
    setEmail,
    role,
    setRole,
    requiresReview,
    setRequiresReview,
    emailError,
    failure: issue === 'failed' ? INVITE_ISSUE_MESSAGES.failed : undefined,
    sent,
    isSending: isPending,
    send,
    inviteAnother,
  };
}
