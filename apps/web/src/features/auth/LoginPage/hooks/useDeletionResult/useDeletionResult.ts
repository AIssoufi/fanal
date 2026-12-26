import { useEffect, useState } from 'react';

import { deletionResultStore } from '../../../store/deletionResultStore';

/**
 * Tells whether the sign-in page opened after the deletion of an account, once: the page keeps the
 * answer for as long as it stays open, and the next one no longer has it.
 *
 * @returns `true` on the page that opened right after the deletion.
 */
export function useDeletionResult(): boolean {
  const [isAccountDeleted] = useState(() => deletionResultStore.getState().isAnnounced);

  useEffect(() => {
    deletionResultStore.getState().dismiss();
  }, []);

  return isAccountDeleted;
}
