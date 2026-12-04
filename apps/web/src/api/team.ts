import { queryOptions } from '@tanstack/react-query';

import { apiClient } from './client';
import { MEMBERS_QUERY_KEY } from './constants';
import type {
  InvitationRequest,
  InvitationResponse,
  MemberListResponse,
  MemberResponse,
  MemberUpdateRequest,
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
