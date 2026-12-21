import { ApiError } from '../ApiError';
import { parseProblemDetails } from '../problems';
import type { SessionResponse } from '../types';
import {
  AUTHORIZATION_HEADER,
  BEARER_SCHEME,
  FORBIDDEN_STATUS,
  MS_PER_SECOND,
  RENEWAL_LOCK_NAME,
  RENEWAL_MARGIN_MS,
  ROLE_NOT_ALLOWED_TYPE,
  UNAUTHORIZED_STATUS,
} from './constants';
import type { Session } from './types';

/** Parameters of {@link toSession}. */
export interface ToSessionParams {
  /** Session that the API answered. */
  response: SessionResponse;
  /** Current time, in milliseconds since 1970. */
  now: number;
  /**
   * Whether the user chose to stay signed in on this computer.
   *
   * @default false
   */
  remember?: boolean;
}

/**
 * Turns the session that the API answered into the one the app keeps: the lifetime of the access
 * token becomes its expiry date. A lifetime that is not a positive number makes the token expire
 * at once, so that the next request renews it.
 *
 * @param params The answer of the API, the current time and the choice to stay signed in.
 * @returns The session to keep in memory.
 * @example toSession({ response, now: 0 }).expiresAt // 900000 when expires_in is 900
 */
export function toSession({ response, now, remember = false }: ToSessionParams): Session {
  const { access_token: accessToken, expires_in: lifetimeSeconds, user, workspace } = response;
  const hasLifetime = Number.isFinite(lifetimeSeconds) && lifetimeSeconds > 0;
  const lifetimeMs = hasLifetime ? lifetimeSeconds * MS_PER_SECOND : 0;
  return { accessToken, expiresAt: now + lifetimeMs, user, workspace, remember };
}

/** What {@link isDemoSession} reads of a session: its user, as the API answered it. */
export interface DemoCheckableSession {
  /** User of the session, possibly incomplete when it comes from outside TypeScript. */
  user?: Partial<Pick<SessionResponse['user'], 'is_demo'>> | null;
}

/**
 * Tells whether a session, open or expired, belongs to Visiteur Démo, the shared account of the
 * demo, as the API says it (`user.is_demo`): the app never compares the address itself.
 *
 * @param session Session of the store, its expired one, or `null` without any.
 * @returns Whether its user is the demo account; `false` when the API did not say so.
 * @example isDemoSession(sessionStore.getState().session) // true after « Essayer la démo »
 */
export function isDemoSession(session: DemoCheckableSession | null | undefined): boolean {
  return session?.user?.is_demo === true;
}

/** What {@link isPasswordlessSession} reads of a session: its user, as the API answered it. */
export interface PasswordCheckableSession {
  /** User of the session, possibly incomplete when it comes from outside TypeScript. */
  user?: Partial<Pick<SessionResponse['user'], 'has_password'>> | null;
}

/**
 * Tells whether a session, open or expired, belongs to an account without a password, as the API
 * says it (`user.has_password`): an account created with Google, which signs in again with
 * Google, or the shared demo account.
 *
 * @param session Session of the store, its expired one, or `null` without any.
 * @returns Whether the API said that the user has no password; `false` when it did not say so,
 *   so that the password stays the way back in.
 * @example isPasswordlessSession(sessionStore.getState().expiredSession) // true for Jade Morel
 */
export function isPasswordlessSession(
  session: PasswordCheckableSession | null | undefined,
): boolean {
  return session?.user?.has_password === false;
}

/** What {@link isSameAccount} reads of a session: the ids of its user and of its workspace. */
export interface AccountCheckableSession {
  /** User of the session, possibly incomplete when it comes from outside TypeScript. */
  user?: Partial<Pick<SessionResponse['user'], 'id'>> | null;
  /** Workspace of the session, possibly incomplete when it comes from outside TypeScript. */
  workspace?: Partial<Pick<SessionResponse['workspace'], 'id'>> | null;
}

/** Parameters of {@link isSameAccount}. */
export interface IsSameAccountParams {
  /** One session, or `null` without any. */
  session: AccountCheckableSession | null | undefined;
  /** The session to compare it with, or `null` without any. */
  otherSession: AccountCheckableSession | null | undefined;
}

/**
 * Tells whether an id is one the API gave: a string that is not empty.
 *
 * @param id Value of an id, of any kind.
 * @returns Whether it can identify a user or a workspace.
 */
function isKnownId(id: unknown): id is string {
  return typeof id === 'string' && id !== '';
}

/**
 * Tells whether two sessions belong to the same account: the same user, in the same workspace.
 * Their access tokens may differ, as after a renewal.
 *
 * @param params The two sessions.
 * @returns Whether both name the same user and the same workspace; `false` when an id is missing
 *   from either, so that a session nobody can identify is never taken for another.
 * @example isSameAccount({ session: renewed, otherSession: refused }) // true after a renewal
 */
export function isSameAccount({ session, otherSession }: IsSameAccountParams): boolean {
  const userId = session?.user?.id;
  const workspaceId = session?.workspace?.id;
  const hasIds = isKnownId(userId) && isKnownId(workspaceId);
  const isSameUser = userId === otherSession?.user?.id;
  const isSameWorkspace = workspaceId === otherSession?.workspace?.id;
  return hasIds && isSameUser && isSameWorkspace;
}

/** Parameters of {@link isRenewalDue}. */
export interface IsRenewalDueParams {
  /** Session whose access token to check. */
  session: Session;
  /** Current time, in milliseconds since 1970. */
  now: number;
}

/**
 * Tells whether the access token of a session must be renewed before a request leaves: it has
 * expired, or expires within {@link RENEWAL_MARGIN_MS}.
 *
 * @param params The session and the current time.
 * @returns Whether to renew first.
 */
export function isRenewalDue({ session, now }: IsRenewalDueParams): boolean {
  const remainingMs = session.expiresAt - now;
  const hasValidExpiry = Number.isFinite(remainingMs);
  return !hasValidExpiry || remainingMs <= RENEWAL_MARGIN_MS;
}

/** Parameters of {@link withAccessToken}. */
export interface WithAccessTokenParams {
  /** Request about to leave. */
  request: Request;
  /** Session whose token the request carries; without one, it leaves as it is. */
  session: Session | null;
}

/**
 * Puts the access token of a session in the `Authorization` header of a request.
 *
 * @param params The request and the session.
 * @returns The same request, with the header when there is a session.
 */
export function withAccessToken({ request, session }: WithAccessTokenParams): Request {
  if (session) {
    request.headers.set(AUTHORIZATION_HEADER, `${BEARER_SCHEME} ${session.accessToken}`);
  }
  return request;
}

/**
 * Tells whether the API refused to renew the session: the refresh token of the cookie is missing,
 * expired, replaced or closed. Any other failure, such as a lost network, says nothing of it.
 *
 * @param error Error of the renewal, of any kind.
 * @returns Whether the session has ended.
 */
export function isSessionRefused(error: unknown): boolean {
  return error instanceof ApiError && error.status === UNAUTHORIZED_STATUS;
}

/**
 * Tells whether the API refused a request for the role of the user (403 `role-not-allowed`): an
 * admin may have changed that role since the session opened.
 *
 * @param response Response of the API; its body stays unread, for the caller.
 * @returns Whether the role of the user was refused.
 */
export async function isRoleRefused(response: Response): Promise<boolean> {
  if (response.status !== FORBIDDEN_STATUS) {
    return false;
  }
  const body: unknown = await response
    .clone()
    .json()
    .catch(() => undefined);
  return parseProblemDetails(body)?.type === ROLE_NOT_ALLOWED_TYPE;
}

/**
 * Tells whether a value can take Web Locks, to guard against browsers and test environments
 * without them.
 *
 * @param value Value of `navigator.locks`, possibly missing.
 * @returns Whether it has a `request` method.
 */
function isLockManager(value: unknown): value is LockManager {
  const isObject = typeof value === 'object' && value !== null;
  return isObject && 'request' in value && typeof value.request === 'function';
}

/**
 * Gives the Web Locks of the browser, shared by the tabs of the app.
 *
 * @returns The lock manager, or `undefined` when the browser has none.
 */
export function readLockManager(): LockManager | undefined {
  const hasNavigator = typeof navigator !== 'undefined';
  // Typed as always there, but missing in old browsers and in jsdom.
  const locks: unknown = hasNavigator ? navigator.locks : undefined;
  return isLockManager(locks) ? locks : undefined;
}

/** Parameters of {@link runWithRenewalLock}. */
export interface RunWithRenewalLockParams<Result> {
  /** Work to do while no other tab renews the session. */
  task: () => Promise<Result>;
  /** Web Locks to take: the ones of the browser by default, if it has them. */
  locks?: LockManager;
}

/**
 * Runs a task while holding the renewal lock, shared by every tab of the app: a tab that renews
 * the session waits for the one already renewing, then sends the cookie that one received.
 * Without Web Locks, the task runs at once.
 *
 * @param params The task and the lock manager.
 * @returns What the task resolved to; the lock goes back once it settles.
 */
export async function runWithRenewalLock<Result>({
  task,
  locks = readLockManager(),
}: RunWithRenewalLockParams<Result>): Promise<Result> {
  if (!locks) {
    return task();
  }
  return locks.request(RENEWAL_LOCK_NAME, task);
}
