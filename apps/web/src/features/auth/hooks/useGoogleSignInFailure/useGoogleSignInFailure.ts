import { useNavigate } from '@tanstack/react-router';
import { useEffect, useState } from 'react';

import type { GoogleSignInFailure } from '../../../../router/types';

/** Parameters of {@link useGoogleSignInFailure}. */
export interface UseGoogleSignInFailureParams {
  /** Reason in the address of the sign-in page, from `?echec=`. */
  failure?: GoogleSignInFailure;
  /** Page of `?retour=`, which the address keeps. */
  returnPath?: string;
}

/**
 * Keeps the reason of a failed sign-in with Google that the address of the sign-in page held when
 * it opened, as the API sends the browser back there, and drops it from the address, `retour`
 * kept, so that a reload or the back button does not tell it again. Must be rendered inside a
 * router.
 *
 * @param params The reason in the address, and the page to come back to.
 * @returns The reason the page opened with, or `undefined`.
 */
export function useGoogleSignInFailure({ failure, returnPath }: UseGoogleSignInFailureParams = {}):
  GoogleSignInFailure | undefined {
  const navigate = useNavigate();
  const [openingFailure] = useState(failure);

  useEffect(() => {
    if (failure === undefined) {
      return;
    }
    void navigate({ to: '/connexion', search: { retour: returnPath }, replace: true });
  }, [failure, returnPath, navigate]);

  return openingFailure;
}
