import type { PostCreateRequest, PostResponse } from '../../../api/types';

/**
 * Copies a post into the request of a new draft, as « Dupliquer » of the CalendarWeek mockup
 * does: its title, its text, its thread, its accounts and its media, in their order. The planned
 * date and the repetition stay behind, for the user to choose again: the copy of a published post
 * would otherwise start in the past.
 *
 * @param post The post to copy, as the API gives it.
 * @returns The values of the new draft.
 * @example toDuplicateRequest(post) // { title: 'Portrait de verrier', body: '…', … }
 */
export function toDuplicateRequest(post: PostResponse): PostCreateRequest {
  return {
    title: post.title,
    body: post.body,
    thread: [...post.thread],
    account_ids: post.targets.map(({ account_id: accountId }) => accountId),
    media_ids: post.media.map(({ id }) => id),
  };
}
