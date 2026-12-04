import { useMutation } from '@tanstack/react-query';

import { renewSession } from '../../../../api/session/renewal';
import { requestEditorAccess } from '../../../../api/team';
import { getAccessRequestError, isAccessNotNeededError } from '../../utils';

/**
 * Renews the session after the API answered that the role of the user already creates posts, so
 * that the editor replaces the access denied screen. A renewal that fails leaves the message that
 * asks to reload the page.
 *
 * @param error Error of `requestEditorAccess`, of any kind.
 */
function followRoleChange(error: unknown): void {
  if (isAccessNotNeededError(error)) {
    renewSession().catch(() => undefined);
  }
}

/** What {@link useAccessRequest} gives to the access denied screen. */
export interface AccessRequest {
  /** Whether the API took the request, which then replaces the buttons. */
  isSent: boolean;
  /** Name of the admin who receives the request, once sent; `undefined` before. */
  adminName: string | undefined;
  /** Why the last request failed, or `undefined`. */
  error: string | undefined;
  /** Whether a request is on its way, which disables the button. */
  isSending: boolean;
  /** Sends the request of the editor role. */
  send: () => void;
}

/**
 * Sends the request of the editor role of a viewer (`POST /access-requests`), from « Demander
 * l’accès rédacteur ». Once the API took it, the screen tells which admin received it; a failure
 * tells why, and the button sends again. When the role already creates posts, the session is
 * renewed, and the app follows the role that an admin gave since.
 *
 * @returns Whether the request was sent, the admin, the failure and the sender.
 */
export function useAccessRequest(): AccessRequest {
  const { data, error, isPending, isSuccess, mutate } = useMutation({
    mutationFn: requestEditorAccess,
    onError: followRoleChange,
  });
  return {
    isSent: isSuccess,
    adminName: data?.admin_name,
    error: error === null ? undefined : getAccessRequestError(error),
    isSending: isPending,
    send: () => {
      mutate();
    },
  };
}
