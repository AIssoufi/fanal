import type { MoveRefusal, ProblemIssue, SessionResponse } from '../../api/types';
import type { ProblemResponseParams } from '../auth/responses';
import { MOCK_POST_PROBLEMS } from './constants';
import type { MockPostSeed } from './types';
import { stampMockChange, toMockMove } from './utils';

/** Dates of the body of a move. */
export interface MockMove {
  /** New date, in UTC as the API answers it. */
  scheduledAt: string;
  /** Date that the user saw, in milliseconds since 1970, or `null` for a post without one. */
  seenAt: number | null;
}

/** What {@link readMockMove} gives: the dates of the move, or the values refused. */
export type ReadMockMoveResult =
  | {
      /** The dates of the move. */
      move: MockMove;
      /** None: the body is valid. */
      issues?: undefined;
    }
  | {
      /** None: the body is refused. */
      move?: undefined;
      /** The refused values. */
      issues: ProblemIssue[];
    };

/**
 * Reads a date of a body.
 *
 * @param value Value of the body, of any shape.
 * @returns Its time in milliseconds since 1970, or `undefined` when it is no date.
 */
function readTime(value: unknown): number | undefined {
  const time = typeof value === 'string' ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? undefined : time;
}

/**
 * Reads the body of `POST /posts/{post_id}/move`, as the API does.
 *
 * @param body Body of the request, of any shape.
 * @returns The dates of the move, or the values refused.
 * @example readMockMove({ scheduled_at: '2026-12-05T11:00:00Z', seen_scheduled_at: null })
 */
export function readMockMove(body: unknown): ReadMockMoveResult {
  const isObject = typeof body === 'object' && body !== null;
  const scheduledAt = readTime(isObject && 'scheduled_at' in body ? body.scheduled_at : undefined);
  const seen: unknown =
    isObject && 'seen_scheduled_at' in body ? body.seen_scheduled_at : undefined;
  const seenAt = seen === null ? null : readTime(seen);
  if (scheduledAt === undefined) {
    return { issues: [{ field: 'scheduled_at', code: 'datetime_parsing' }] };
  }
  if (seenAt === undefined) {
    return { issues: [{ field: 'seen_scheduled_at', code: 'datetime_parsing' }] };
  }
  return { move: { scheduledAt: new Date(scheduledAt).toISOString(), seenAt } };
}

/** Problem that answers each reason not to move a post, as the API. */
const REFUSAL_PROBLEMS = {
  role_not_allowed: MOCK_POST_PROBLEMS.roleNotAllowed,
  admin_only: MOCK_POST_PROBLEMS.postMoveAdminOnly,
  review_required: MOCK_POST_PROBLEMS.postMoveReviewRequired,
  published: MOCK_POST_PROBLEMS.postAlreadySent,
  being_sent: MOCK_POST_PROBLEMS.postAlreadySent,
  failed: MOCK_POST_PROBLEMS.postMoveFailedPost,
} as const satisfies Record<MoveRefusal, ProblemResponseParams['problem']>;

/** Parameters of {@link findMockMoveRefusal}. */
export interface FindMockMoveRefusalParams {
  /** Post to move. */
  post: MockPostSeed;
  /** Dates of the move. */
  move: MockMove;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
  /** Workspace of the caller, whose role decides which posts they may move. */
  caller: SessionResponse['workspace'];
}

/**
 * Finds why the API refuses a move, in its order: the right of the caller and the state of the
 * post, then a post that has another date than the one seen, then a new date that is not ahead.
 *
 * @param params The post, the move, the time and the workspace of the caller.
 * @returns The problem to answer, or `undefined` for a move that goes through.
 */
export function findMockMoveRefusal({
  post,
  move,
  now,
  caller,
}: FindMockMoveRefusalParams): ProblemResponseParams | undefined {
  const { reason } = toMockMove({ seed: post, now, caller });
  if (reason !== null) {
    return { problem: REFUSAL_PROBLEMS[reason] };
  }
  const plannedAt = post.scheduledAt === null ? null : Date.parse(post.scheduledAt);
  if (plannedAt !== move.seenAt) {
    return { problem: MOCK_POST_PROBLEMS.postChanged };
  }
  const isAhead = Date.parse(move.scheduledAt) > now;
  if (!isAhead) {
    return {
      problem: MOCK_POST_PROBLEMS.invalidRequest,
      errors: [{ field: 'scheduled_at', code: 'past_date' }],
    };
  }
  return undefined;
}

/** Parameters of {@link moveMockPost}. */
export interface MoveMockPostParams {
  /** Post to move. */
  post: MockPostSeed;
  /** Its new date, in UTC. */
  scheduledAt: string;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/**
 * Moves a post of the mocks to another date; its status and its repetition stay.
 *
 * @param params The post, its new date and the time.
 * @returns The post, moved.
 */
export function moveMockPost({ post, scheduledAt, now }: MoveMockPostParams): MockPostSeed {
  return { ...stampMockChange({ seed: post, now }), scheduledAt };
}
