import { useState } from 'react';

import { InvalidInvitation } from '../InvalidInvitation/InvalidInvitation';
import { InvitationForm } from '../InvitationForm/InvitationForm';
import { useInvitationLink } from './hooks/useInvitationLink/useInvitationLink';
import { InvitationLoadError } from './InvitationLoadError/InvitationLoadError';
import { InvitationSkeleton } from './InvitationSkeleton/InvitationSkeleton';

/** Props of {@link InvitationSteps}. */
export interface InvitationStepsProps {
  /** Token of the link that opened the page; without it, the link no longer works. */
  token?: string;
}

/**
 * Content of the card of the page of an invitation, from the Invitation mockup: a skeleton while
 * the API reads it, then the form; « Impossible d’ouvrir l’invitation » with « Réessayer » when
 * the API cannot give it; or the link that no longer works, as soon as the API refuses it, on
 * opening or on sending. The title of the step that replaces another one after a press takes the
 * focus. Give it a new key when the token changes, so that it starts again.
 */
export function InvitationSteps({ token }: InvitationStepsProps) {
  const { invitation, isInvalid, isLoading, isUnreachable, isRetrying, retry } = useInvitationLink({
    token,
  });
  const [isRefusedOnSending, setIsRefusedOnSending] = useState(false);
  const [hasRetried, setHasRetried] = useState(false);

  if (isInvalid || isRefusedOnSending) {
    return <InvalidInvitation autoFocus={isRefusedOnSending || hasRetried} />;
  }
  if (isLoading) {
    return <InvitationSkeleton />;
  }
  if (isUnreachable) {
    return (
      <InvitationLoadError
        isRetrying={isRetrying}
        onRetry={() => {
          setHasRetried(true);
          return retry();
        }}
      />
    );
  }
  return (
    <InvitationForm
      token={token}
      invitation={invitation}
      autoFocus={hasRetried}
      onInvalidLink={() => {
        setIsRefusedOnSending(true);
      }}
    />
  );
}
