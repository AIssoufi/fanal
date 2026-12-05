import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import { isDemoSession } from '../../api/session/utils';

/**
 * Tells whether the signed-in user is Visiteur Démo, the shared account of the demo, from the
 * session store: the banner of the demo, the demo menu and the reset dialog follow it. Once the
 * session expires, the expired one answers, so that the page under the dialog keeps its banner.
 *
 * @returns Whether the session, open or expired, belongs to the demo account.
 */
export function useIsDemoSession(): boolean {
  return useStore(sessionStore, (state) => isDemoSession(state.session ?? state.expiredSession));
}
