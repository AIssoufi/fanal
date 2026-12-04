import { useStore } from 'zustand';

import { sessionStore } from '../../api/session/store';
import { POST_WRITER_ROLES } from './constants';

/**
 * Tells whether the signed-in user may write, change and delete posts: admins and editors may,
 * viewers only read them, and the API refuses their changes with a 403.
 *
 * The role of an expired session still counts, so that the page under the session expired dialog
 * keeps its buttons.
 *
 * @returns Whether the role of the session lets the user change posts; `false` without a session.
 */
export function useCanWritePosts(): boolean {
  const role = useStore(
    sessionStore,
    (state) => (state.session ?? state.expiredSession)?.workspace.role,
  );
  return role !== undefined && POST_WRITER_ROLES.has(role);
}
