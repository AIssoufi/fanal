import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { invitationQueryOptions } from '../../../../../../api/team';
import type { InvitationPreviewResponse } from '../../../../../../api/types';
import { isInvalidInvitationError } from '../../../../utils/invitation';

/** Parameters of {@link useInvitationLink}. */
export interface UseInvitationLinkParams {
  /** Token of the link, from the `jeton` parameter of the page. */
  token?: string;
}

/** What {@link useInvitationLink} tells of the link of an invitation. */
export interface InvitationLink {
  /** What the page shows of the invitation, once the API told it; `undefined` before or without. */
  invitation: InvitationPreviewResponse | undefined;
  /** Whether the link no longer works: no token, or a token that the API refused. */
  isInvalid: boolean;
  /** Whether the first read of a token has not answered yet. */
  isLoading: boolean;
  /** Whether the API could not give the invitation: a lost network or a server error. */
  isUnreachable: boolean;
  /** Whether an unreachable invitation is read again. */
  isRetrying: boolean;
  /** Reads the invitation again, after it was unreachable. */
  retry: () => Promise<unknown>;
}

/**
 * Reads the invitation of a link through the data layer, which the route started to read. A link
 * without a token reads nothing and no longer works. A lost network or a server error stays on
 * the page, which offers to read again, rather than opening the server error page: the visitor
 * has no account yet. While it reads again, the invitation stays unreachable, so that the page
 * keeps its button busy instead of going back to its skeleton.
 *
 * @param params The token of the link.
 * @returns The invitation, the state of its read, and how to read it again.
 */
export function useInvitationLink({ token = '' }: UseInvitationLinkParams = {}): InvitationLink {
  const hasToken = token !== '';
  const { data, error, isPending, isFetching, refetch } = useQuery({
    ...invitationQueryOptions(token),
    enabled: hasToken,
    throwOnError: false,
  });
  const [isRetryAsked, setIsRetryAsked] = useState(false);
  const isRefused = isInvalidInvitationError(error);
  const hasNoInvitation = hasToken && data === undefined;
  const hasFailed = error !== null && !isRefused;
  const isRetrying = hasNoInvitation && isRetryAsked && isFetching;
  const isUnreachable = hasNoInvitation && (hasFailed || isRetrying);

  /** Reads the invitation again, and tells it as a retry until the read answers. */
  const retry = async () => {
    setIsRetryAsked(true);
    try {
      return await refetch();
    } finally {
      setIsRetryAsked(false);
    }
  };

  return {
    invitation: data,
    isInvalid: !hasToken || isRefused,
    isLoading: hasToken && isPending && !isRetrying,
    isUnreachable,
    isRetrying,
    retry,
  };
}
