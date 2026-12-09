import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';

import { googleSignUpQueryOptions } from '../../../../../api/auth';
import type { GoogleSignUpResponse } from '../../../../../api/types';
import { isGoogleSignUpExpired } from '../../../utils/errors';

/** What {@link useGoogleSignUpAddress} tells of the address of the sign-up with Google. */
export interface GoogleSignUpAddress {
  /** Address that Google verified, and its name or `null`; `undefined` before or without. */
  account: GoogleSignUpResponse | undefined;
  /** Whether the sign-up expired: the browser has no address of Google, or it waited too long. */
  isExpired: boolean;
  /**
   * Whether the API could not be reached, so that the address is unknown. It stays true while
   * the address is read again, until that read answers.
   */
  isUnreachable: boolean;
  /** Whether an address that could not be read is read again. */
  isRetrying: boolean;
  /** Reads the address again, after the API could not be reached. */
  retry: () => Promise<unknown>;
}

/**
 * Reads the address that Google verified without an account, which the route started to read.
 * The API answers an expired sign-up with a 401, which stays on the step; a server error (5xx)
 * opens the server error page, as every read with nothing to show, and a lost network stays on
 * the step, which offers to read again (decision of the designer on écart #144). While it reads
 * again, the address stays unreachable, so that the step keeps its button busy instead of
 * showing nothing: TanStack Query puts a read without data back to pending, without its error.
 *
 * @returns The address, or why there is none, and how to read it again.
 */
export function useGoogleSignUpAddress(): GoogleSignUpAddress {
  const { data, error, isFetching, refetch } = useQuery(googleSignUpQueryOptions());
  const [isRetryAsked, setIsRetryAsked] = useState(false);
  const isExpired = isGoogleSignUpExpired(error);
  const hasNoAddress = data === undefined;
  const hasFailed = error !== null && !isExpired;
  const isRetrying = hasNoAddress && isRetryAsked && isFetching;

  /** Reads the address again, and tells it as a retry until the read answers. */
  const retry = async () => {
    setIsRetryAsked(true);
    try {
      return await refetch();
    } finally {
      setIsRetryAsked(false);
    }
  };

  return {
    account: data,
    isExpired,
    isUnreachable: hasNoAddress && (hasFailed || isRetrying),
    isRetrying,
    retry,
  };
}
