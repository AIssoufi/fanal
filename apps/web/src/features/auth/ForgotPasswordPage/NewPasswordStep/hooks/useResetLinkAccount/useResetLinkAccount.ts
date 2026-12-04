import { useQuery } from '@tanstack/react-query';

import { passwordResetLinkQueryOptions } from '../../../../../../api/auth';
import { isInvalidResetLinkError } from '../../../../utils/resetErrors';

/** Parameters of {@link useResetLinkAccount}. */
export interface UseResetLinkAccountParams {
  /** Token of the link, from the `jeton` parameter of the page. */
  token?: string;
}

/** What {@link useResetLinkAccount} tells of a password reset link. */
export interface ResetLinkAccount {
  /** Address of the account of the link, once the API told it; `undefined` before or without. */
  email: string | undefined;
  /** Whether the API refused the link: unknown, used, replaced or expired. */
  isInvalid: boolean;
}

/**
 * Reads the account of a password reset link through the data layer, without using the link, so
 * that the page names the account. A server error opens the server error page, as for every
 * read; a lost network leaves the address unknown, and the form still works.
 *
 * @param params The token of the link.
 * @returns The address of the account, and whether the link no longer works.
 */
export function useResetLinkAccount({
  token = '',
}: UseResetLinkAccountParams = {}): ResetLinkAccount {
  const { data, error } = useQuery(passwordResetLinkQueryOptions(token));
  return { email: data?.email, isInvalid: isInvalidResetLinkError(error) };
}
