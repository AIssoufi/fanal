import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';

import { POSTS_QUERY_KEY } from '../../../../api/constants';
import { createPost, postQueryOptions } from '../../../../api/posts';
import type { PostResponse } from '../../../../api/types';
import { useToast } from '../../../../hooks/useToast/useToast';
import { DRAFT_TOASTS } from '../../../compose/constants/texts';
import { toDuplicateRequest } from '../../utils/duplicate';

/** What {@link useDuplicatePost} gives the calendar. */
export interface UseDuplicatePostResult {
  /** Saves a copy of the post as a new draft, then opens it in the editor. */
  duplicate: (post: PostResponse) => void;
  /** Whether a copy is being saved. */
  isDuplicating: boolean;
}

/**
 * Runs « Dupliquer » of the CalendarWeek mockup: saves a copy of a post as a new draft of the user
 * (`POST /posts`), without its planned date nor its repetition, then opens the copy in the editor.
 * The lists of posts refresh; a copy that cannot be saved tells it in a toast, whose
 * « Réessayer » sends it again, and the calendar stays.
 *
 * @returns The action and whether it runs.
 */
export function useDuplicatePost(): UseDuplicatePostResult {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { mutate, isPending } = useMutation({
    mutationFn: (post: PostResponse) => createPost(toDuplicateRequest(post)),
    onSuccess: (copy) => {
      void queryClient.invalidateQueries({ queryKey: [POSTS_QUERY_KEY] });
      queryClient.setQueryData(postQueryOptions(copy.id).queryKey, copy);
      void navigate({ to: '/publier/$postId', params: { postId: copy.id } });
    },
    onError: (_error, post) => {
      showToast({
        tone: 'error',
        message: DRAFT_TOASTS.failed,
        actionLabel: DRAFT_TOASTS.retry,
        onAction: () => {
          mutate(post);
        },
      });
    },
  });

  return { duplicate: mutate, isDuplicating: isPending };
}
