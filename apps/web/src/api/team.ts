import { queryOptions } from '@tanstack/react-query';

import { authClient } from './authClient';
import { apiClient } from './client';
import { INVITATION_QUERY_KEY, MEMBERS_QUERY_KEY } from './constants';
import type {
  AccessRequestResponse,
  InvitationAcceptRequest,
  InvitationPreviewResponse,
  InvitationRequest,
  InvitationResponse,
  MemberListResponse,
  MemberResponse,
  MemberUpdateRequest,
  SessionResponse,
} from './types';
import { readApiData } from './utils';

/**
 * Reads the team of the workspace (`GET /members`): its members, in the order they joined it,
 * with their role and whether their posts go through a review. Every member reads it.
 *
 * @returns The members of the workspace.
 * @throws {ApiError} 401 `invalid-access-token` once the renewal failed, 403 `no-workspace`, or a
 *   5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function listMembers(): Promise<MemberListResponse> {
  return readApiData<MemberListResponse>(await apiClient.GET('/members'));
}

/**
 * Query of the members of the workspace, which the Accounts page loads before it shows.
 *
 * @returns The options of the query, for `useQuery` or a route loader.
 */
export function membersQueryOptions() {
  return queryOptions({ queryKey: MEMBERS_QUERY_KEY, queryFn: listMembers });
}

/** Parameters of {@link updateMember}. */
export interface UpdateMemberParams {
  /** Id of the user whose membership changes. */
  userId: string;
  /** Role or review to change; a field left out stays. */
  changes: MemberUpdateRequest;
}

/**
 * Changes the role of a member, or whether their posts go through a review
 * (`PATCH /members/{user_id}`). Only an editor's posts do: the API keeps `false` for the others.
 *
 * @param params The member and the changes.
 * @returns The member, changed.
 * @throws {ApiError} 403 `role-not-allowed` for an editor or a viewer, 404 `member-not-found`,
 *   409 `last-admin` when the workspace would lose its last admin, 422, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function updateMember({
  userId,
  changes,
}: UpdateMemberParams): Promise<MemberResponse> {
  return readApiData<MemberResponse>(
    await apiClient.PATCH('/members/{user_id}', {
      params: { path: { user_id: userId } },
      body: changes,
    }),
  );
}

/**
 * Invites an address to the workspace with a role (`POST /invitations`): the API sends it a link
 * valid for 7 days, which replaces the invitation still pending of the address.
 *
 * @param body The address, the role and whether the posts of an editor go through a review.
 * @returns The invitation sent, with the address in lowercase and the end of its validity.
 * @throws {ApiError} 403 `role-not-allowed` for an editor or a viewer, 409 `already-member` for
 *   a member of the workspace, 409 `member-elsewhere` for an account of another workspace, 422
 *   for an incomplete address, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function inviteMember(body: InvitationRequest): Promise<InvitationResponse> {
  return readApiData<InvitationResponse>(await apiClient.POST('/invitations', { body }));
}

/**
 * Reads what the page of the link of an invitation shows (`GET /invitations/{token}`), without a
 * session: the address, the workspace, who invites, the role, and whether the address has an
 * account already.
 *
 * @param token Token of the link, from the `jeton` parameter of the page.
 * @returns What the page shows.
 * @throws {ApiError} 404 `invitation-not-found` for a link unknown, replaced, accepted or expired,
 *   422 for a token too long, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function readInvitation(token: string): Promise<InvitationPreviewResponse> {
  return readApiData<InvitationPreviewResponse>(
    await authClient.GET('/invitations/{token}', { params: { path: { token } } }),
  );
}

/**
 * Query of an invitation, which the page of its link loads before it shows: what an invitation
 * tells does not change while it is pending, so it stays fresh.
 *
 * @param token Token of the link, from the `jeton` parameter of the page.
 * @returns The options of the query, for `useQuery` or a route loader.
 */
export function invitationQueryOptions(token: string) {
  return queryOptions({
    queryKey: [INVITATION_QUERY_KEY, token] as const,
    queryFn: () => readInvitation(token),
    staleTime: Infinity,
  });
}

/** Parameters of {@link acceptInvitation}. */
export interface AcceptInvitationParams {
  /** Token of the link, from the `jeton` parameter of the page. */
  token: string;
  /** Name and password of a new account, or the password alone of the account of the address. */
  body: InvitationAcceptRequest;
}

/**
 * Joins the workspace of an invitation (`POST /invitations/{token}/accept`), with a new account or
 * the one of the address, and opens a session there: the API sets its cookie, as a sign-in does.
 *
 * @param params The token of the link and the body.
 * @returns The session that opened.
 * @throws {ApiError} 401 `invalid-credentials` for a wrong password, 404 `invitation-not-found`,
 *   409 `already-member` or `member-elsewhere`, 422 for a name or a password that breaks a rule,
 *   429, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function acceptInvitation({
  token,
  body,
}: AcceptInvitationParams): Promise<SessionResponse> {
  return readApiData<SessionResponse>(
    await authClient.POST('/invitations/{token}/accept', {
      params: { path: { token } },
      body,
    }),
  );
}

/**
 * Sends the request of a viewer for the editor role (`POST /access-requests`): the API e-mails
 * it to the admin who joined the workspace first.
 *
 * @returns The name of the admin who receives the request.
 * @throws {ApiError} 409 `access-not-needed` for an admin or an editor, 409 `no-admin` for a
 *   workspace without an admin left, 429 after 3 requests in a day, or a 5xx.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function requestEditorAccess(): Promise<AccessRequestResponse> {
  return readApiData<AccessRequestResponse>(await apiClient.POST('/access-requests'));
}
