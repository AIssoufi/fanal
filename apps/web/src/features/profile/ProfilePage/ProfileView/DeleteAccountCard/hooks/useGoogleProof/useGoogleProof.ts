import { useNavigate } from '@tanstack/react-router';
import { useCallback, useRef, useState } from 'react';

import { startGoogleDeletionProof } from '../../../../../../../api/deletion';
import { usePageRestored } from '../../../../../../../hooks/usePageRestored/usePageRestored';
import { followAuthorization } from '../../../../../../../utils/navigation';

/** Parameters of {@link useGoogleProof}. */
export interface UseGoogleProofParams {
  /** Runs when the proof cannot start, with the error of any kind. */
  onRefused: (error: unknown) => void;
}

/** How to prove who the user is with Google, from {@link useGoogleProof}. */
export interface GoogleProof {
  /** Sends the browser to Google; does nothing while a proof starts. */
  start: () => Promise<void>;
  /** Gives up a proof that is starting: its answer then changes nothing. */
  cancel: () => void;
  /** Whether a proof is starting, until the browser leaves for Google. */
  isStarting: boolean;
}

/**
 * Starts the proof with Google of a user who deletes their account: the API prepares the page of
 * Google and the browser goes there, then comes back to the profile with the outcome in its
 * address. Unlike a sign-in, the session of the app stays open. With the mocks, the address is
 * the profile itself, which opens in the app.
 *
 * @param params What to do with a proof that cannot start.
 * @returns How to start and give up the proof, and whether it is starting.
 */
export function useGoogleProof({ onRefused }: UseGoogleProofParams): GoogleProof {
  const navigate = useNavigate();
  // The start on its way. The state changes on the next render: the ref stops a second click of
  // the same render, and tells an answer that comes after a cancellation from one still awaited.
  const currentStartRef = useRef<symbol>(undefined);
  const [isStarting, setIsStarting] = useState(false);

  const cancel = useCallback(() => {
    currentStartRef.current = undefined;
    setIsStarting(false);
  }, []);

  // The page left for Google comes back from the cache of the browser as it was: starting.
  usePageRestored(cancel);

  /** Asks the API for the page of Google, then goes there. */
  async function start(): Promise<void> {
    if (currentStartRef.current !== undefined) {
      return;
    }
    const thisStart = Symbol('start');
    currentStartRef.current = thisStart;
    setIsStarting(true);
    let url: string;
    try {
      ({ authorize_url: url } = await startGoogleDeletionProof());
    } catch (error) {
      if (currentStartRef.current === thisStart) {
        cancel();
        onRefused(error);
      }
      return;
    }
    if (currentStartRef.current !== thisStart) {
      return;
    }
    followAuthorization({
      url,
      openInApp: (href) => {
        cancel();
        void navigate({ href, replace: true });
      },
    });
  }

  return { start, cancel, isStarting };
}
