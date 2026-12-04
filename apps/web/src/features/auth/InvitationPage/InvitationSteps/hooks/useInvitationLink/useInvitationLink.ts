import { useQuery } from '@tanstack/react-query';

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
}

/**
 * Reads the invitation of a link through the data layer, which the route loaded before the page
 * showed. A server error opens the server error page, as for every read; a link without a token
 * reads nothing and no longer works.
 *
 * @param params The token of the link.
 * @returns The invitation, and whether the link no longer works.
 */
export function useInvitationLink({ token = '' }: UseInvitationLinkParams = {}): InvitationLink {
  const hasToken = token !== '';
  const { data, error } = useQuery({ ...invitationQueryOptions(token), enabled: hasToken });
  return { invitation: data, isInvalid: !hasToken || isInvalidInvitationError(error) };
}
