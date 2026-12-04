import { useQuery } from '@tanstack/react-query';

import { draftsQueryOptions } from '../../../../api/posts';
import type { PostListResponse } from '../../../../api/types';
import { useHasSession } from '../../../../hooks/useHasSession/useHasSession';

/**
 * Counts the drafts of a list.
 *
 * @param list Answer of `GET /posts`.
 * @returns The number of drafts.
 */
function countDrafts(list: PostListResponse): number {
  return list.items.length;
}

/**
 * Gives the number of drafts of the workspace, shown next to "Brouillons" in the navigation. It
 * shares the cache of the list of the Drafts screen, so a deletion there updates it. It reads
 * nothing without a session, and gives nothing until the API answers or when it fails: the
 * navigation then leaves the count out, and a server error never replaces the page with the
 * server error page, which only the reads of the page itself lead to.
 *
 * @returns The number of drafts, or `undefined` while it is unknown.
 */
export function useDraftCount(): number | undefined {
  const hasSession = useHasSession();
  const { data } = useQuery({
    ...draftsQueryOptions(),
    select: countDrafts,
    enabled: hasSession,
    throwOnError: false,
  });
  return data;
}
