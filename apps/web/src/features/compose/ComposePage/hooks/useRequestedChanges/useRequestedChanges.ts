import { useQuery } from '@tanstack/react-query';

import { postHistoryQueryOptions } from '../../../../../api/reviews';
import type { PostEventResponse, PostResponse } from '../../../../../api/types';
import { findRequestedChanges } from '../../../utils/review';

/**
 * Gives the request of changes that sent a post back to its author, for the banner of the
 * editor: it reads the history of the post (`GET /posts/{post_id}/history`) only while the post
 * waits for its changes. A history that cannot be read shows no banner.
 *
 * @param post Post open in the editor, as the API answers it; none for a new one.
 * @returns The latest event of the history when it is a request of changes, otherwise `null`.
 */
export function useRequestedChanges(post: PostResponse | undefined): PostEventResponse | null {
  const isSentBack = post?.status === 'changes_requested';
  const { data } = useQuery({
    ...postHistoryQueryOptions(post?.id ?? ''),
    enabled: isSentBack,
    throwOnError: false,
  });
  return isSentBack ? findRequestedChanges(data?.items) : null;
}
