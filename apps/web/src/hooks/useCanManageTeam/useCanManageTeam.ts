import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import { useIsDemoSession } from '../useIsDemoSession/useIsDemoSession';
import { TEAM_MANAGER_ROLES } from './constants';

/**
 * Tells whether the signed-in user may change the team (invite a member, change a role or a
 * review) and the connected accounts. Only admins may; the API refuses the others with a 403. The
 * shared account of the demo never may, even as an admin: a change would lock out the other
 * visitors, who sign in to the same account.
 *
 * The role of an expired session still counts, so that the page under the session expired dialog
 * keeps its buttons.
 *
 * @returns Whether the role of the session lets the user manage the team; `false` in the demo and
 *   without a session.
 */
export function useCanManageTeam(): boolean {
  const isDemo = useIsDemoSession();
  const role = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.role,
  );
  const isManager = role !== undefined && TEAM_MANAGER_ROLES.has(role);
  return isManager && !isDemo;
}
