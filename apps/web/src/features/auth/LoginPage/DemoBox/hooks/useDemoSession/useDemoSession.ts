import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useRef, useState } from 'react';

import { openDemoSession } from '../../../../../../api/auth';
import { sessionStore } from '../../../../../../api/session/store';
import { composeDraftStore } from '../../../../../compose/store/composeDraftStore';
import type { DemoError } from '../../../../types';
import { getDemoError } from '../../../../utils/demo';

/** Parameters of {@link useDemoSession}. */
export interface UseDemoSessionParams {
  /** Called once the demo session is open and the tab forgot the other account, to leave the page. */
  onOpened?: () => unknown;
}

/** What {@link useDemoSession} gives to the box "Découvrir sans compte". */
export interface DemoSession {
  /** Opens the demo session; does nothing while one is opening. */
  open: () => Promise<void>;
  /** Whether the demo session is opening, until the page is left. */
  isOpening: boolean;
  /** Why the last try failed, or `undefined` before a try, during one and after a success. */
  error: DemoError | undefined;
}

/**
 * Opens the shared demo account from the sign-in page: `POST /auth/demo`, then the session opens
 * as a sign-in without "Rester connecté", the tab forgets the reads of the API and the draft that
 * another account left there, and `onOpened` runs. A failure tells why, and a new try is possible
 * at once; a second call while the first one runs sends nothing.
 *
 * @param params What to do once the session is open.
 * @returns How to open the demo, whether it is opening, and why it failed.
 */
export function useDemoSession({ onOpened }: UseDemoSessionParams = {}): DemoSession {
  const queryClient = useQueryClient();
  // The state changes on the next render: the ref stops a second click of the same render.
  const isOpeningRef = useRef(false);
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState<DemoError>();

  const open = useCallback(async (): Promise<void> => {
    if (isOpeningRef.current) {
      return;
    }
    isOpeningRef.current = true;
    setIsOpening(true);
    setError(undefined);
    try {
      const response = await openDemoSession();
      sessionStore.getState().openSession({ response, remember: false });
    } catch (caught) {
      setError(getDemoError(caught));
      isOpeningRef.current = false;
      setIsOpening(false);
      return;
    }
    queryClient.clear();
    composeDraftStore.getState().clearDraft();
    try {
      await onOpened?.();
    } finally {
      isOpeningRef.current = false;
      setIsOpening(false);
    }
  }, [onOpened, queryClient]);

  return { open, isOpening, error };
}
