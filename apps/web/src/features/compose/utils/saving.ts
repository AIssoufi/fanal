import { createPost, updatePost } from '../../../api/posts';
import type { PostResponse, PostUpdateRequest } from '../../../api/types';
import { fromZonedDateTime } from '../../../utils/timeZones';
import type { ComposeDraft } from '../store/types';

/** Values of a draft that the editor changes, which every saving sends. */
export type SavedDraft = Pick<
  ComposeDraft,
  | 'postId'
  | 'body'
  | 'thread'
  | 'accountIds'
  | 'mediaIds'
  | 'scheduledDate'
  | 'scheduledTime'
  | 'repeat'
>;

/** Parameters of {@link toDraftValues} and {@link saveDraft}. */
export interface SaveDraftParams {
  /** Draft in progress. */
  draft: SavedDraft;
  /** IANA time zone of the user, the clock of the "Date" and "Heure" fields. */
  timeZone: string;
}

/**
 * Gives the values of the draft that the API saves: the text and the thread, the accounts, the
 * media in their order, the planned date in UTC, empty while the fields hold no full date, and the
 * repetition. The title is left out: the editor does not touch it.
 *
 * @param params The draft and the time zone of the user.
 * @returns The body of `POST /posts` or `PATCH /posts/{post_id}`.
 */
export function toDraftValues({ draft, timeZone }: SaveDraftParams) {
  const scheduledAt = fromZonedDateTime({
    date: draft.scheduledDate,
    time: draft.scheduledTime,
    timeZone,
  });
  return {
    body: draft.body,
    thread: [...draft.thread],
    account_ids: [...draft.accountIds],
    media_ids: [...draft.mediaIds],
    scheduled_at: scheduledAt?.toISOString() ?? null,
    repeat_rule: draft.repeat ? 'daily' : null,
  } satisfies PostUpdateRequest;
}

/**
 * Sends the draft in progress to the API: its first saving writes a new draft (`POST /posts`),
 * the next ones change it (`PATCH /posts/{post_id}`).
 *
 * @param params The draft and the time zone of the user.
 * @returns The post that the API saved.
 * @throws {ApiError} When the API refuses the saving, such as a 409 for a post that left the
 *   drafts.
 * @throws {TypeError} When the request cannot reach the API.
 */
export async function saveDraft({ draft, timeZone }: SaveDraftParams): Promise<PostResponse> {
  const values = toDraftValues({ draft, timeZone });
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
