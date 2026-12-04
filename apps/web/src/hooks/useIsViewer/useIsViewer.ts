import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import { VIEWER_ROLE } from './constants';

/**
 * Tells whether the signed-in user is a viewer of their workspace, who reads the calendar and the
 * stats but creates no post: the API refuses their changes with a 403. The role of an expired
 * session still counts, so that the page under the session expired dialog stays as it was.
 *
 * @returns Whether the role of the session is `viewer`; `false` without a session, or for an
 *   unknown role, whose changes the API judges.
 */
export function useIsViewer(): boolean {
  const role = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.role,
  );
  return role === VIEWER_ROLE;
}
