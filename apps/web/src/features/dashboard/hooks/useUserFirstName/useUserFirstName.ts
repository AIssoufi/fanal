import { useStore } from 'zustand';

import { sessionStore } from '../../../../api/session/store';
import { getFirstName } from '../../../../utils/names';

/**
 * Gives the first name of the signed-in user, to greet them, and follows the session as it opens
 * and ends.
 *
 * @returns « Camille », or `undefined` without a session or a name.
 */
export function useUserFirstName(): string | undefined {
  const name = useStore(sessionStore, (state) => state.session?.user.name);
  return getFirstName(name);
}
