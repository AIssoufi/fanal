import type { PostEventResponse, PostHistoryResponse, SessionResponse } from '../../api/types';
import { REVIEW_COMMENT_MAX_LENGTH } from '../../constants/reviews';
import { isReviewRequired } from '../../hooks/useRequiresReview/utils';
import type { MockAccountsState } from '../accounts/types';
import { listMockPostAccounts } from '../accounts/postAccounts';
import type { MockAccount } from '../auth/types';
import type { MockPostSeed } from '../posts/types';
import { getMockChangedAt, stampMockChange } from '../posts/utils';
import { isRecord } from '../utils';
import { MOCK_DECISION_STATUSES } from './constants';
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

/** Parameters of {@link canMockCancelDecision} and {@link listMockHistory}. */
export interface MockCallerEventsParams extends ListMockEventsParams {
  /** Member who calls the route, with their role; none counts as a member who decided nothing. */
  caller?: MockAccount;
}

/**
 * Tells whether a member may cancel the last decision on a post of the mocks, as
 * `can_cancel_decision` of the API: an admin took it, and the post stays as the decision left it,
 * in the status that it gave and changed at its time, an approved post before its date.
 *
 * @param params The state, the post, the time of the request and the member who calls it.
 * @returns Whether « Annuler ma décision » may cancel it.
 * @example canMockCancelDecision({ state, seed: approved, now: Date.now(), caller: account })
 */
export function canMockCancelDecision({
  state,
  seed,
  now,
  caller,
}: MockCallerEventsParams): boolean {
  if (caller?.workspace.role !== 'admin') {
    return false;
  }
  const last = listMockEvents({ state, seed, now }).at(-1);
  const decidedStatus = last && MOCK_DECISION_STATUSES[last.kind];
  if (!last || decidedStatus === undefined) {
    return false;
  }
  const isTheirDecision = last.member?.id === caller.id;
  const isChangedSince = Date.parse(last.at) !== getMockChangedAt({ seed, now });
  const isAsDecided = seed.status === decidedStatus && !isChangedSince;
  if (!isTheirDecision || !isAsDecided) {
    return false;
  }
  if (last.kind !== 'approved') {
    return true;
  }
  const isDateAhead = seed.scheduledAt !== null && Date.parse(seed.scheduledAt) > now;
  return isDateAhead;
}

/**
 * Cancels the last decision on a post of the mocks, as `POST /posts/{post_id}/cancel-decision`
 * does once {@link canMockCancelDecision} allows it: the decision leaves the history, and the post
 * waits for a review again, changed at the time of the request.
 *
 * @param params The state, the post and the time of the request.
 * @returns The post, `pending_review`.
 */
export function cancelMockDecision({ state, seed, now }: ListMockEventsParams): MockPostSeed {
  state.events.set(seed.id, listMockEvents({ state, seed, now }).slice(0, -1));
  return { ...stampMockChange({ seed, now }), status: 'pending_review' };
}

/**
 * Builds the history of a post of the mocks as `GET /posts/{post_id}/history` answers it: its
 * events, the latest first, then the writing of its draft by its author, and whether the member
 * who reads it may cancel its last decision.
 *
 * @param params The state, the post, the time of the request and the member who reads it.
 * @returns The history of the post.
 */
export function listMockHistory({
  state,
  seed,
  now,
  caller,
}: MockCallerEventsParams): PostHistoryResponse {
  const changedAt = getMockChangedAt({ seed, now });
  const created: PostEventResponse = {
    kind: 'created',
    member: { ...seed.author },
    at: new Date(seed.createdAt ?? changedAt).toISOString(),
    comment: null,
  };
  const events = [...listMockEvents({ state, seed, now })];
  return {
    items: [...events.reverse(), created],
    can_cancel_decision: canMockCancelDecision({ state, seed, now, caller }),
  };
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
  const postAccounts = listMockPostAccounts({
    state: accounts,
    workspaceId: workspace.id,
    networks: post.networks,
  });
  return isReviewRequired({
    role: workspace.role,
    requiresReview: workspace.requires_review,
    accounts: postAccounts,
    isSentBack: post.status === 'changes_requested',
  });
}
