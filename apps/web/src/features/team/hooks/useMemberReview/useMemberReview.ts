import { useMutation, useQueryClient } from '@tanstack/react-query';

import { MEMBERS_QUERY_KEY } from '../../../../api/constants';
import { updateMember } from '../../../../api/team';
import type { MemberListResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { TEAM_TEXTS } from '../../constants/texts';
import { replaceMember, setMemberReview } from '../../utils/members';

/** Review to give a member. */
export interface ChangeReviewParams {
  /** Id of the member. */
  userId: string;
  /** Whether their posts go through a review. */
  requiresReview: boolean;
}

/** What {@link useMemberReview} gives to the team section. */
export interface MemberReview {
  /** Ticks or unticks the review of a member. */
  changeReview: (params: ChangeReviewParams) => void;
}

/**
 * Changes whether the posts of a member go through a review, from the box of the Accounts mockup.
 * The box follows the click at once; once the API answers, the member takes its answer. When the
 * change fails, the box goes back and an error toast offers to try again.
 *
 * @returns How to change the review of a member.
 */
export function useMemberReview(): MemberReview {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { mutate } = useMutation({
    mutationFn: ({ userId, requiresReview }: ChangeReviewParams) =>
      updateMember({ userId, changes: { requires_review: requiresReview } }),
    onMutate: async ({ userId, requiresReview }) => {
      await queryClient.cancelQueries({ queryKey: MEMBERS_QUERY_KEY });
      queryClient.setQueryData<MemberListResponse>(MEMBERS_QUERY_KEY, (team) =>
        setMemberReview({ team, userId, requiresReview }),
      );
    },
    onSuccess: (member) => {
      queryClient.setQueryData<MemberListResponse>(MEMBERS_QUERY_KEY, (team) =>
        replaceMember({ team, member }),
      );
    },
    onError: (_error, params) => {
      queryClient.setQueryData<MemberListResponse>(MEMBERS_QUERY_KEY, (team) =>
        setMemberReview({ team, userId: params.userId, requiresReview: !params.requiresReview }),
      );
      showToast({
        tone: 'error',
        message: TEAM_TEXTS.reviewFailed,
        actionLabel: TEAM_TEXTS.retry,
        onAction: () => {
          mutate(params);
        },
      });
    },
  });

  return { changeReview: mutate };
}
