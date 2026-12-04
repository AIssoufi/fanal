import type { MemberListResponse, MemberResponse } from '../../../api/types';

/** Parameters of {@link setMemberReview}. */
export interface SetMemberReviewParams {
  /** Team in the cache, or nothing before its first read. */
  team: MemberListResponse | undefined;
  /** Id of the member whose review changes. */
  userId: string;
  /** New review of the member. */
  requiresReview: boolean;
}

/**
 * Changes the review of a member in the team of the cache, before the API answers, so that the
 * box follows the click at once.
 *
 * @param params The team, the member and the review.
 * @returns A new team, or the same value when there is no team.
 */
export function setMemberReview({
  team,
  userId,
  requiresReview,
}: SetMemberReviewParams): MemberListResponse | undefined {
  if (!team) {
    return team;
  }
  return {
    items: team.items.map((member) =>
      member.user_id === userId ? { ...member, requires_review: requiresReview } : member,
    ),
  };
}

/** Parameters of {@link replaceMember}. */
export interface ReplaceMemberParams {
  /** Team in the cache, or nothing before its first read. */
  team: MemberListResponse | undefined;
  /** Member as the API answered it. */
  member: MemberResponse;
}

/**
 * Puts a member as the API answered it in the team of the cache, in its place.
 *
 * @param params The team and the member.
 * @returns A new team, or the same value when there is no team.
 */
export function replaceMember({
  team,
  member,
}: ReplaceMemberParams): MemberListResponse | undefined {
  if (!team) {
    return team;
  }
  return {
    items: team.items.map((other) => (other.user_id === member.user_id ? member : other)),
  };
}
