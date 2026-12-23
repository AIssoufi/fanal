import { useEffect, useState } from 'react';

import { accountDeletedStore } from '../../../store/accountDeletedStore';

/**
 * Tells whether the sign-in page opened after the deletion of an account, once: the page keeps the
 * answer for as long as it stays open, and the next one no longer has it.
 *
 * @returns `true` on the page that opened right after the deletion.
 */
export function useAccountDeletedNotice(): boolean {
  const [isAccountDeleted] = useState(() => accountDeletedStore.getState().isAnnounced);

  useEffect(() => {
    accountDeletedStore.getState().dismiss();
  }, []);

  return isAccountDeleted;
}
