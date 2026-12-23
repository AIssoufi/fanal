import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { DELETION_PREVIEW_QUERY_KEY } from './constants';
import type {
  DeletionPreviewResponse,
  DeletionRequest,
  GoogleAuthorizationResponse,
} from './types';
import { ensureApiSuccess, readApiData } from './utils';

/**
 * Reads what the deletion of the account of the signed-in user removes and leaves
 * (`GET /me/deletion`): their workspace, how many other members it has, and whether they are its
 * only admin. Deletes nothing.
 *
 * @returns The workspace and its other members.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function readDeletionPreview(): Promise<DeletionPreviewResponse> {
  return readApiData<DeletionPreviewResponse>(await apiClient.GET('/me/deletion'));
}

/**
 * Query of what the deletion of the account removes and leaves, read each time the dialog opens:
 * the team may have changed since. Offline, it fails at once instead of waiting for the network,
 * which would leave the button of the dialog busy.
 *
 * @returns The options of the query, for `query` or `useQuery`.
 */
export function deletionPreviewQueryOptions() {
  return queryOptions({
    queryKey: DELETION_PREVIEW_QUERY_KEY,
    queryFn: readDeletionPreview,
    networkMode: 'always',
  });
}

/**
 * Starts the proof with Google of a user who deletes their account (`POST /me/deletion/google`):
 * the API keeps it in a cookie, so the request carries the cookies of the API. Google sends the
 * browser back to the profile, with the outcome in `suppression`. Deletes nothing.
 *
 * @returns The page of Google, or the profile itself with the mocks.
 * @throws {ApiError} 503 `google-sign-in-unavailable` when the API has no client of Google, 403
 *   `demo-account-locked` for the shared demo account, or another 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function startGoogleDeletionProof(): Promise<GoogleAuthorizationResponse> {
  return readApiData<GoogleAuthorizationResponse>(
    await apiClient.POST('/me/deletion/google', { credentials: 'include' }),
  );
}

/**
 * Deletes the account of the signed-in user for good (`POST /me/deletion`), once they proved who
 * they are: with their password, or with the proof that a confirmation with Google left in a
 * cookie, which the request then carries. The API closes every session of the account and drops
 * the cookies of the browser.
 *
 * @param body Password of the account, or none to use the proof from Google.
 * @throws {ApiError} 422 for a wrong password (`wrong_password` on `password`), 409
 *   `google-proof-missing`, `google-proof-expired` or `last-admin`, 403 `demo-account-locked`, 429
 *   after too many wrong passwords, 401 once the session is gone, or a 5xx. Nothing is deleted.
 * @throws {TypeError} When no answer comes back: the account may be deleted or not.
 */
export async function deleteAccount(body: DeletionRequest): Promise<void> {
  ensureApiSuccess(await apiClient.POST('/me/deletion', { body, credentials: 'include' }));
}
