import { createPost, updatePost } from '../../../api/posts';
import type { PostResponse } from '../../../api/types';
import type { ComposeDraft } from '../store/types';

/**
 * Sends the draft in progress to the API: its first saving writes a new draft (`POST /posts`),
 * the next ones change it (`PATCH /posts/{post_id}`). Only the text and the accounts leave: the
 * editor does not touch the other values yet.
 *
 * @param draft Draft in progress.
 * @returns The post that the API saved.
 * @throws {ApiError} When the API refuses the saving, such as a 409 for a post that left the
 *   drafts.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function saveDraft(
  draft: Pick<ComposeDraft, 'postId' | 'body' | 'accountIds'>,
): Promise<PostResponse> {
  const values = { body: draft.body, account_ids: [...draft.accountIds] };
  if (draft.postId === null) {
    return createPost(values);
  }
  return updatePost({ postId: draft.postId, changes: values });
}

/**
 * Tells whether the draft holds changes that the API has not saved, or was never saved.
 *
 * @param draft Draft in progress, or `null`.
 * @returns Whether a saving has something to send.
 */
export function hasUnsavedChanges(draft: ComposeDraft | null): boolean {
  if (!draft) {
    return false;
  }
  return draft.postId === null || draft.revision > draft.savedRevision;
}
