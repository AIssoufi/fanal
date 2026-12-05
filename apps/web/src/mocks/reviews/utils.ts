import type { PostEventResponse, PostHistoryResponse, SessionResponse } from '../../api/types';
import { REVIEW_COMMENT_MAX_LENGTH } from '../../constants/reviews';
import { isReviewRequired } from '../../hooks/useRequiresReview/utils';
import { MOCK_SOCIAL_ACCOUNTS } from '../accounts/constants';
import type { MockAccountsState } from '../accounts/types';
import { findLiveMockAccount } from '../accounts/utils';
import type { MockPostSeed } from '../posts/types';
import { getMockChangedAt } from '../posts/utils';
import { isRecord } from '../utils';
import type { MockReviewComment, MockReviewsState } from './types';

/** Parameters of {@link getMockSeedEvents}. */
export interface GetMockSeedEventsParams {
  /** Post of the mocks. */
  seed: MockPostSeed;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/**
 * Gives the events of a post of the mocks before any request: a post that waits for a review was
 * submitted by its author at its last change, as the demo of the API does.
 *
 * @param params The post of the mocks and the time of the request.
 * @returns Its submission, or none for any other post.
 */
export function getMockSeedEvents({ seed, now }: GetMockSeedEventsParams): PostEventResponse[] {
  if (seed.status !== 'pending_review') {
    return [];
  }
  const at = new Date(getMockChangedAt({ seed, now })).toISOString();
  return [{ kind: 'submitted', member: { ...seed.author }, at, comment: null }];
}

/** Parameters of {@link listMockEvents} and {@link listMockHistory}. */
export interface ListMockEventsParams extends GetMockSeedEventsParams {
  /** State of the mocks of the reviews. */
  state: MockReviewsState;
}

/**
 * Gives the submissions and the decisions of a post of the mocks, the oldest first: those that
 * requests wrote, or else those of its seed.
 *
 * @param params The state, the post and the time of the request.
 * @returns Its events, without the writing of its draft.
 */
export function listMockEvents({ state, seed, now }: ListMockEventsParams): PostEventResponse[] {
  return state.events.get(seed.id) ?? getMockSeedEvents({ seed, now });
}

/**
 * Builds the history of a post of the mocks as `GET /posts/{post_id}/history` answers it: its
 * events, the latest first, then the writing of its draft by its author.
 *
 * @param params The state, the post and the time of the request.
 * @returns The history of the post.
 */
export function listMockHistory({ state, seed, now }: ListMockEventsParams): PostHistoryResponse {
  const changedAt = getMockChangedAt({ seed, now });
  const created: PostEventResponse = {
    kind: 'created',
    member: { ...seed.author },
    at: new Date(seed.createdAt ?? changedAt).toISOString(),
    comment: null,
  };
  const events = [...listMockEvents({ state, seed, now })];
  return { items: [...events.reverse(), created] };
}

/** Parameters of {@link addMockEvent}. */
export interface AddMockEventParams extends ListMockEventsParams {
  /** Submission or decision to add after the others. */
  event: PostEventResponse;
}

/**
 * Adds an event to the history of a post of the mocks, after its other events.
 *
 * @param params The state, the post, the event and the time of the request.
 */
export function addMockEvent({ state, seed, now, event }: AddMockEventParams): void {
  state.events.set(seed.id, [...listMockEvents({ state, seed, now }), event]);
}

/** Parameters of {@link readMockReviewComment}. */
export interface ReadMockReviewCommentParams {
  /** JSON body of the request, of any shape; none for an approval sent without a body. */
  body: unknown;
  /** Whether the decision needs a comment, as a request of changes does. */
  isRequired: boolean;
}

/**
 * Reads the comment of a decision as the API does: a text of 2,000 characters at most, kept
 * trimmed. An approval takes none, a blank one counting as none; a request of changes refuses a
 * missing or blank one (`blank_comment`).
 *
 * @param params The body of the request and whether the decision needs a comment.
 * @returns The comment, `null` for none, or the issues of the body.
 * @example readMockReviewComment({ body: { comment: ' Parfait. ' }, isRequired: false })
 * // { comment: 'Parfait.' }
 */
export function readMockReviewComment({
  body,
  isRequired,
}: ReadMockReviewCommentParams): MockReviewComment {
  const isWithoutBody = body === undefined || body === null;
  if (isWithoutBody && !isRequired) {
    return { comment: null };
  }
  if (!isRecord(body)) {
    return { issues: [{ field: 'body', code: 'model_attributes_type' }] };
  }
  const { comment } = body;
  const isLeftOut = comment === undefined || (comment === null && !isRequired);
  if (isLeftOut) {
    return isRequired ? { issues: [{ field: 'comment', code: 'missing' }] } : { comment: null };
  }
  if (typeof comment !== 'string') {
    return { issues: [{ field: 'comment', code: 'string_type' }] };
  }
  if (Array.from(comment).length > REVIEW_COMMENT_MAX_LENGTH) {
    return { issues: [{ field: 'comment', code: 'string_too_long' }] };
  }
  const text = comment.trim();
  if (text !== '') {
    return { comment: text };
  }
  return isRequired ? { issues: [{ field: 'comment', code: 'blank_comment' }] } : { comment: null };
}

/** Parameters of {@link mockPostNeedsReview}. */
export interface MockPostNeedsReviewParams {
  /** Workspace of the member who sends the post out, as their session gives it. */
  workspace: SessionResponse['workspace'];
  /** Post of the mocks. */
  post: MockPostSeed;
  /** State of the mocks of the accounts, whose settings may ask a review. */
  accounts: MockAccountsState;
}

/**
 * Tells whether a post of the mocks goes through a review, as the API decides it: when all the
 * posts of the member do, or when the member is an editor and one of the accounts of the post
 * asks a review of the editors, or a review sent the post back. A post names its accounts by
 * network, one per network in a workspace of the mocks.
 *
 * @param params The workspace of the member, the post and the accounts.
 * @returns Whether the member submits the post rather than sending it out.
 */
export function mockPostNeedsReview({
  workspace,
  post,
  accounts,
}: MockPostNeedsReviewParams): boolean {
  const postAccounts = post.networks.flatMap((network) => {
    const account = findLiveMockAccount({
      state: accounts,
      workspaceId: workspace.id,
      accountId: MOCK_SOCIAL_ACCOUNTS[network],
    });
    return account ? [account] : [];
  });
  return isReviewRequired({
    role: workspace.role,
    requiresReview: workspace.requires_review,
    accounts: postAccounts,
    isSentBack: post.status === 'changes_requested',
  });
}
