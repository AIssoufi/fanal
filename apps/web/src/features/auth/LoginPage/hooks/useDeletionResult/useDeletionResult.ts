import { useEffect, useState } from 'react';

import { type DeletionResult, deletionResultStore } from '../../../store/deletionResultStore';

/**
 * Tells how the deletion of an account ended when the sign-in page opens right after it, once:
 * the page keeps the answer for as long as it stays open, and the next one no longer has it.
 *
 * @returns The result on the page that opened right after the deletion, `null` on any other.
 */
export function useDeletionResult(): DeletionResult | null {
  const [result] = useState(() => deletionResultStore.getState().result);

  useEffect(() => {
    deletionResultStore.getState().dismiss();
  }, []);

  return result;
}
