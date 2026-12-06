import { useQuery } from '@tanstack/react-query';

import { pendingPostsQueryOptions } from '../../../../api/reviews';
import type { PostListResponse } from '../../../../api/types';
import { useCanReviewPosts } from '../../../../hooks/useCanReviewPosts/useCanReviewPosts';
import { useHasSession } from '../../../../hooks/useHasSession/useHasSession';

/**
 * Counts the posts of a list.
 *
 * @param list Answer of `GET /posts`.
 * @returns The number of posts.
 */
function countPosts(list: PostListResponse): number {
  return list.items.length;
}

/**
 * Gives the number of posts that wait for a review, shown next to « À valider » in the sidebar
 * of an admin and « Publications à valider » in the menu of a phone. It shares the cache of the
 * list of `/validation`, so a decision updates it. It reads nothing without a session or for a
 * member who does not approve posts, and gives nothing until the API answers or when it fails:
 * the navigation then leaves the count out, and a server error never replaces the page with the
 * server error page.
 *
 * @returns The number of posts to review, or `undefined` while it is unknown.
 */
export function usePendingReviewCount(): number | undefined {
  const hasSession = useHasSession();
  const canReviewPosts = useCanReviewPosts();
  const isCounted = hasSession && canReviewPosts;
  const { data } = useQuery({
    ...pendingPostsQueryOptions(),
    select: countPosts,
    enabled: isCounted,
    throwOnError: false,
  });
  return data;
}
