import { authClient } from './authClient';
import type { LoginRequest, SessionResponse, SignUpRequest } from './types';
import { readApiData } from './utils';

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
