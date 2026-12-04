import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { PROFILE_QUERY_KEY } from './constants';
import type { PasswordChangeRequest, ProfileResponse, ProfileUpdateRequest } from './types';
import { ensureApiSuccess, readApiData } from './utils';

/**
 * Reads the profile of the signed-in user (`GET /me`): name, address, time zone, when they last
 * chose their password and when the session of this tab started.
 *
 * @returns The profile.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function readProfile(): Promise<ProfileResponse> {
  return readApiData<ProfileResponse>(await apiClient.GET('/me'));
}

/**
 * Query of the profile of the signed-in user, which the profile page loads before it shows.
 *
 * @returns The options of the query, for `useQuery` or `ensureQueryData`.
 */
export function profileQueryOptions() {
  return queryOptions({ queryKey: PROFILE_QUERY_KEY, queryFn: readProfile });
}

/**
 * Changes the name, the address or the time zone of the signed-in user (`PATCH /me`); a value
 * left out stays.
 *
 * @param body Values to change.
 * @returns The profile, changed, with the address in lowercase and the name without its
 *   surrounding blanks.
 * @throws {ApiError} 409 `email-taken`, 422 for a value that breaks a rule, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function updateProfile(body: ProfileUpdateRequest): Promise<ProfileResponse> {
  return readApiData<ProfileResponse>(await apiClient.PATCH('/me', { body }));
}

/**
 * Changes the password of the signed-in user (`POST /me/password`). The API then closes their
 * other sessions and keeps the one of this tab.
 *
 * @param body Current password and new password.
 * @throws {ApiError} 422 for a wrong current password (`wrong_password` on `current_password`) or
 *   a new one that breaks a rule, 429 after too many wrong passwords, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function changePassword(body: PasswordChangeRequest): Promise<void> {
  ensureApiSuccess(await apiClient.POST('/me/password', { body }));
}
