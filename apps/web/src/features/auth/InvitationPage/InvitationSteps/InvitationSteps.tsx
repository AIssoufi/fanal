import { useState } from 'react';

import { InvalidInvitation } from '../InvalidInvitation/InvalidInvitation';
import { InvitationForm } from '../InvitationForm/InvitationForm';
import { useInvitationLink } from './hooks/useInvitationLink/useInvitationLink';

/** Props of {@link InvitationSteps}. */
export interface InvitationStepsProps {
  /** Token of the link that opened the page; without it, the link no longer works. */
  token?: string;
}

/**
 * Content of the card of the page of an invitation: the form once the API told the invitation,
 * or the link that no longer works, as soon as the API refuses it, on opening or on sending. The
 * title of that step takes the focus when it replaces the form. Give it a new key when the token
 * changes, so that it starts again.
 */
export function InvitationSteps({ token }: InvitationStepsProps) {
  const { invitation, isInvalid } = useInvitationLink({ token });
  const [isRefusedOnSending, setIsRefusedOnSending] = useState(false);

  if (isInvalid || isRefusedOnSending) {
    return <InvalidInvitation autoFocus={isRefusedOnSending} />;
  }
  return (
    <InvitationForm
      token={token}
      invitation={invitation}
      onInvalidLink={() => {
        setIsRefusedOnSending(true);
      }}
    />
  );
}
