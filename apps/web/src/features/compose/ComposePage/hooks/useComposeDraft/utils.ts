import { EDITABLE_STATUSES } from '../../../../../api/constants';
import type { PostResponse } from '../../../../../api/types';
import { toZonedDateTime } from '../../../../../utils/timeZones';
import { DEFAULT_SCHEDULED_TIME } from '../../../store/constants';
import type { ComposeDraft, ResumedPost } from '../../../store/types';

/** Parameters of {@link isDraftOfScreen}. */
export interface IsDraftOfScreenParams {
  /** Draft in progress, or `null`. */
  draft: ComposeDraft | null;
  /** Id of the signed-in user, or `undefined` without a session. */
  ownerId: string | undefined;
  /** Id of the post of the address, or `undefined` for a new post. */
  postId: string | undefined;
}

/**
 * Tells whether the draft in progress belongs to the screen: written by the signed-in user and,
 * for the address of a saved post, about that post.
 *
 * @param params The draft, the user and the post of the address.
 * @returns Whether the editor shows the draft in progress.
 */
export function isDraftOfScreen({ draft, ownerId, postId }: IsDraftOfScreenParams): boolean {
  const isOwnDraft = draft !== null && ownerId !== undefined && draft.ownerId === ownerId;
  if (!isOwnDraft) {
    return false;
  }
  return postId === undefined || draft.postId === postId;
}

/**
 * Tells whether a new post may go on with the draft in progress: one of the user, never saved.
 * A saved one is in the drafts, so "Nouvelle publication" starts afresh.
 *
 * @param params The draft and the user; the post is left out.
 * @returns Whether the draft in progress fits a new post.
 */
export function fitsNewPost({ draft, ownerId }: Omit<IsDraftOfScreenParams, 'postId'>): boolean {
  return isDraftOfScreen({ draft, ownerId, postId: undefined }) && draft?.postId === null;
}

/** Parameters of {@link toResumedPost}. */
export interface ToResumedPostParams {
  /** Post that the API gave. */
  post: PostResponse;
  /** IANA time zone of the user, the clock of the "Date" and "Heure" fields. */
  timeZone: string;
}

/**
 * Gives what the editor resumes of a saved post: its text and its thread, its accounts, its
 * media in their order, its planned date on the clock of the user and its repetition.
 *
 * @param params The post and the time zone of the user.
 * @returns The post to resume; without a planned date, an empty day at the default time.
 */
export function toResumedPost({ post, timeZone }: ToResumedPostParams): ResumedPost {
  const planned = toZonedDateTime({ value: post.scheduled_at, timeZone });
  return {
    id: post.id,
    body: post.body,
    thread: [...post.thread],
    accountIds: post.targets.map(({ account_id: accountId }) => accountId),
    mediaIds: post.media.map(({ id }) => id),
    scheduledDate: planned?.date ?? '',
    scheduledTime: planned?.time ?? DEFAULT_SCHEDULED_TIME,
    repeat: post.repeat_rule === 'daily',
  };
}

/**
 * Tells whether a post may still change in the editor, from its status.
 *
 * @param post Post that the API gave, or `undefined` before it arrives.
 * @returns Whether it is a draft or a post sent back by a review; `true` before it arrives.
 */
export function isEditablePost(post: Pick<PostResponse, 'status'> | undefined): boolean {
  return post === undefined || EDITABLE_STATUSES.includes(post.status);
}
