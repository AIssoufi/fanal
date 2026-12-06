import { ApiError } from '../../api/ApiError';
import { getProblemCode } from '../../api/problems';
import {
  ACCESS_DENIED_TEXTS,
  ACCESS_REQUEST_PROBLEM_CODES,
  ACCESS_REQUESTS_PER_DAY,
  TOO_MANY_REQUESTS_STATUS,
} from './constants';

/**
 * Reads a name of any type, without its surrounding blanks.
 *
 * @param name Name from the session or the API.
 * @returns The name, or an empty text when it is not a text.
 */
function readName(name: unknown): string {
  return typeof name === 'string' ? name.trim() : '';
}

/**
 * Writes the text of the access denied screen, which names the workspace of the viewer.
 *
 * @param workspaceName Name of the workspace of the session, of any type.
 * @returns The text, without the workspace when it has no name.
 * @example formatAccessDeniedDescription('Maison Lumen') // "Votre rôle de lecteur dans l’espace Maison Lumen permet de consulter…"
 */
export function formatAccessDeniedDescription(workspaceName: unknown): string {
  const name = readName(workspaceName);
  const start =
    name === ''
      ? ACCESS_DENIED_TEXTS.descriptionWithoutWorkspace
      : `${ACCESS_DENIED_TEXTS.descriptionStart} ${name}`;
  return `${start} ${ACCESS_DENIED_TEXTS.descriptionEnd}`;
}

/**
 * Writes the message of a sent request, which names the admin who receives it.
 *
 * @param adminName Name of the admin that the API answered, of any type.
 * @returns The message, without the admin when the API named none.
 * @example formatSentMessage('Camille Roux') // "Demande envoyée à Camille Roux. Vous recevrez un e-mail dès sa réponse."
 */
export function formatSentMessage(adminName: unknown): string {
  const name = readName(adminName);
  const sent =
    name === '' ? ACCESS_DENIED_TEXTS.sentWithoutName : `${ACCESS_DENIED_TEXTS.sentTo} ${name}.`;
  return `${sent} ${ACCESS_DENIED_TEXTS.replyByEmail}`;
}

/**
 * Tells whether the API refused the request because the role of the user already creates posts:
 * an admin made them an editor or an admin since their session opened.
 *
 * @param error Error of `requestEditorAccess`, of any kind.
 * @returns Whether the API answered 409 `access-not-needed`.
 */
export function isAccessNotNeededError(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    getProblemCode(error) === ACCESS_REQUEST_PROBLEM_CODES.accessNotNeeded
  );
}

/**
 * Tells why a request of the editor role failed: a role that needs none any more, a workspace
 * without an admin, too many requests in a day, or a server that does not answer.
 *
 * @param error Error of `requestEditorAccess`, of any kind.
 * @returns The message to show under the buttons.
 */
export function getAccessRequestError(error: unknown): string {
  if (!(error instanceof ApiError)) {
    return ACCESS_DENIED_TEXTS.failed;
  }
  if (error.status === TOO_MANY_REQUESTS_STATUS) {
    return `${ACCESS_DENIED_TEXTS.tooManyRequestsStart} ${String(ACCESS_REQUESTS_PER_DAY)} ${ACCESS_DENIED_TEXTS.tooManyRequestsEnd}`;
  }
  if (isAccessNotNeededError(error)) {
    return ACCESS_DENIED_TEXTS.accessNotNeeded;
  }
  if (getProblemCode(error) === ACCESS_REQUEST_PROBLEM_CODES.noAdmin) {
    return ACCESS_DENIED_TEXTS.noAdmin;
  }
  return ACCESS_DENIED_TEXTS.failed;
}
