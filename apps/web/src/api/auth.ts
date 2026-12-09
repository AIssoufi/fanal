import { queryOptions } from '@tanstack/react-query';

import { authClient } from './authClient';
import { GOOGLE_SIGN_UP_QUERY_KEY, PASSWORD_RESET_LINK_QUERY_KEY } from './constants';
import type {
  GoogleAuthorizationResponse,
  GoogleSignInRequest,
  GoogleSignUpRequest,
  GoogleSignUpResponse,
  LoginRequest,
  PasswordResetAccount,
  PasswordResetConfirmRequest,
  PasswordResetLink,
  PasswordResetRequest,
  SessionResponse,
  SignUpRequest,
} from './types';
import { ensureApiSuccess, readApiData } from './utils';

/**
 * Signs a user in (`POST /auth/login`): the API puts the refresh token in its cookie and answers
 * the session.
 *
 * @param body Address, password and whether to stay signed in on this computer.
 * @returns The session that opened.
 * @throws {ApiError} 401 `invalid-credentials`, 403 `no-workspace`, 422 or 429.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function logIn(body: LoginRequest): Promise<SessionResponse> {
  return readApiData<SessionResponse>(await authClient.POST('/auth/login', { body }));
}

/**
 * Opens a session of the shared demo account, Visiteur Démo, without a password
 * (`POST /auth/demo`): the API puts the refresh token in its cookie and answers the session, which
 * ends with the browser.
 *
 * @returns The session that opened.
 * @throws {ApiError} 503 `demo-unavailable` without the demo data, or 429 after too many demo
 *   sessions from the IP address.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function openDemoSession(): Promise<SessionResponse> {
  return readApiData<SessionResponse>(await authClient.POST('/auth/demo'));
}

/**
 * Starts a sign-in with Google (`POST /auth/google`): the API keeps the sign-in on its way in a
 * cookie and answers the page of Google where the browser goes next. Google then sends the
 * browser back to the API, which opens the session and sends it on to the page of `return_path`.
 *
 * @param body Whether to stay signed in on this computer, the page of the app to open once signed
 *   in, and, from the session expired dialog, the address of the account that signs in again:
 *   Google then offers it first, and the API opens no session on another address.
 * @returns The page of Google, or a page of the app itself with the mocks.
 * @throws {ApiError} 503 `google-sign-in-unavailable` when the API has no client of Google, 422.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function startGoogleSignIn(
  body: GoogleSignInRequest,
): Promise<GoogleAuthorizationResponse> {
  return readApiData<GoogleAuthorizationResponse>(await authClient.POST('/auth/google', { body }));
}

/**
 * Reads the address that Google verified without an account, and the name it gave
 * (`GET /auth/google/signup`), from the cookie that the end of a sign-in with Google set.
 *
 * @returns The address, and the name or `null`.
 * @throws {ApiError} 401 `google-sign-up-expired` without the cookie or once it expired, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function readGoogleSignUp(): Promise<GoogleSignUpResponse> {
  return readApiData<GoogleSignUpResponse>(await authClient.GET('/auth/google/signup'));
}

/**
 * Query of the address of a sign-up with Google, which the step of the sign-up loads before it
 * shows. The cookie it reads changes only with a new sign-in with Google, which reloads the app.
 *
 * @returns The options of the query, for `useQuery` or `ensureQueryData`.
 */
export function googleSignUpQueryOptions() {
  return queryOptions({
    queryKey: GOOGLE_SIGN_UP_QUERY_KEY,
    queryFn: readGoogleSignUp,
    staleTime: Infinity,
  });
}

/**
 * Creates the account of the address that Google verified, without a password, its workspace and
 * a session on it (`POST /auth/google/signup`).
 *
 * @param body Name of the workspace, the acceptance of the terms, and the name of the user when
 *   Google gave none.
 * @returns The session that opened.
 * @throws {ApiError} 401 `google-sign-up-expired`, 409 `email-taken`, 422 or 429.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function signUpWithGoogle(body: GoogleSignUpRequest): Promise<SessionResponse> {
  return readApiData<SessionResponse>(await authClient.POST('/auth/google/signup', { body }));
}

/**
 * Creates an account, its workspace and a session on it (`POST /auth/signup`).
 *
 * @param body Name, address, password and name of the workspace.
 * @returns The session that opened.
 * @throws {ApiError} 409 `email-taken`, 422 or 429.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function signUp(body: SignUpRequest): Promise<SessionResponse> {
  return readApiData<SessionResponse>(await authClient.POST('/auth/signup', { body }));
}

/**
 * Renews the session of the cookie (`POST /auth/refresh`): the API replaces the refresh token and
 * answers a new access token. Call it through `renewSession`, which sends one renewal at a time.
 *
 * @returns The renewed session.
 * @throws {ApiError} 401 `invalid-session` when the cookie is missing, expired or closed.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function refreshSession(): Promise<SessionResponse> {
  return readApiData<SessionResponse>(await authClient.POST('/auth/refresh'));
}

/**
 * Signs out (`POST /auth/logout`): the API closes the session of the cookie and drops the cookie.
 * It answers the same without a cookie, or with a closed one.
 *
 * @throws {ApiError} When the API fails (5xx).
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function logOut(): Promise<void> {
  ensureApiSuccess(await authClient.POST('/auth/logout'));
}

/**
 * Asks for a password reset link (`POST /auth/password-reset`). The API answers the same whether
 * the address has an account or not, and sends the link by e-mail when it has one.
 *
 * @param body Address of the account.
 * @throws {ApiError} 422 for an incomplete address, or 429 after too many requests.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function requestPasswordReset(body: PasswordResetRequest): Promise<void> {
  ensureApiSuccess(await authClient.POST('/auth/password-reset', { body }));
}

/**
 * Reads the account of a password reset link (`POST /auth/password-reset/check`), without using
 * the link, so that the page of the link names the account.
 *
 * @param body Token of the link, from the `jeton` parameter of the page.
 * @returns The address of the account.
 * @throws {ApiError} 400 `invalid-reset-link` for a link unknown, used, replaced or expired.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function checkPasswordResetLink(
  body: PasswordResetLink,
): Promise<PasswordResetAccount> {
  return readApiData<PasswordResetAccount>(
    await authClient.POST('/auth/password-reset/check', { body }),
  );
}

/**
 * Query of the account of a password reset link, which the page of the link reads once: the
 * address of a link never changes, so it stays fresh.
 *
 * @param token Token of the link, from the `jeton` parameter of the page.
 * @returns The options of the query, for `useQuery`.
 */
export function passwordResetLinkQueryOptions(token: string) {
  return queryOptions({
    queryKey: [PASSWORD_RESET_LINK_QUERY_KEY, token] as const,
    queryFn: () => checkPasswordResetLink({ token }),
    staleTime: Infinity,
  });
}

/**
 * Chooses a new password with a password reset link (`POST /auth/password-reset/confirm`). The API
 * then closes every session of the account: the user signs in again.
 *
 * @param body Token of the link and the new password.
 * @throws {ApiError} 400 `invalid-reset-link`, or 422 for a password that breaks a rule.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function confirmPasswordReset(body: PasswordResetConfirmRequest): Promise<void> {
  ensureApiSuccess(await authClient.POST('/auth/password-reset/confirm', { body }));
}
