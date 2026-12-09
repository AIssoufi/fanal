import { useQuery } from '@tanstack/react-query';

import { googleSignUpQueryOptions } from '../../../../../api/auth';
import type { GoogleSignUpResponse } from '../../../../../api/types';
import { isGoogleSignUpExpired } from '../../../utils/errors';

/** What {@link useGoogleSignUpAddress} tells of the address of the sign-up with Google. */
export interface GoogleSignUpAddress {
  /** Address that Google verified, and its name or `null`; `undefined` before or without. */
  account: GoogleSignUpResponse | undefined;
  /** Whether the sign-up expired: the browser has no address of Google, or it waited too long. */
  isExpired: boolean;
  /** Whether the API could not be reached, so that the address is unknown. */
  isUnreachable: boolean;
}

/**
 * Reads the address that Google verified without an account, which the route started to read.
 * The API answers an expired sign-up with a 401, which stays on the step; a server error (5xx)
 * opens the server error page, as every read with nothing to show, and a lost network stays on
 * the step too.
 *
 * @returns The address, or why there is none.
 */
export function useGoogleSignUpAddress(): GoogleSignUpAddress {
  const { data, error } = useQuery(googleSignUpQueryOptions());
  const isExpired = isGoogleSignUpExpired(error);
  const hasFailed = error !== null && data === undefined;
  return { account: data, isExpired, isUnreachable: hasFailed && !isExpired };
}
