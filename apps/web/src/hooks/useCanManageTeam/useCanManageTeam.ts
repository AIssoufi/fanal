import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import { TEAM_MANAGER_ROLES } from './constants';

/**
 * Tells whether the signed-in user may change the team: invite a member, change a role or a
 * review. Only admins may; the API refuses the others with a 403.
 *
 * The role of an expired session still counts, so that the page under the session expired dialog
 * keeps its buttons.
 *
 * @returns Whether the role of the session lets the user manage the team; `false` without a
 *   session.
 */
export function useCanManageTeam(): boolean {
  const role = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.role,
  );
  return role !== undefined && TEAM_MANAGER_ROLES.has(role);
}
