import { useStore } from 'zustand';

import { sessionStore } from '../../../../api/session/store';

/**
 * Gives the full name of the signed-in user, whose initials the phone header shows, and follows
 * the session as it opens and ends.
 *
 * @returns « Camille Roux », or `undefined` without a session or a name.
 */
export function useUserName(): string | undefined {
  const name = useStore(sessionStore, (state) => state.session?.user.name)?.trim();
  return name === '' ? undefined : name;
}
