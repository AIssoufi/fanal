import { NETWORKS } from '@fanal/ui';

import type { AccountResponse, ProblemIssue } from '../../api/types';
import { countCharacters } from '../../features/compose/utils/characterCount';
import {
  countSignedCharacters,
  getNetworkSignatures,
} from '../../features/compose/utils/signature';
import { mockMediaState } from '../media/state';
import { findMockMedia } from '../media/utils';
import { MOCK_UNTRIED_TARGET } from './constants';
import type { MockPostSeed, MockTargetSeed } from './types';
import { stampMockChange } from './utils';

/** Parameters of {@link findMockSendingIssues}. */
export interface FindMockSendingIssuesParams {
  /** Draft to send out. */
  post: MockPostSeed;
  /** Whether the sending needs a planned date ahead of now: to schedule, not to publish now. */
  needsDate: boolean;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
  /** Connected accounts of the draft, whose signatures its text counts; none by default. */
  accounts?: readonly AccountResponse[];
}

/**
 * Lists what a draft lacks to go out, in the order of the API (`domain/publishing.py`): a text,
 * an account, messages that fit each network (with the counting of the editor, the text with the
 * signature of each account), a description for each image, and to schedule it a planned date
 * ahead of now.
 *
 * @param params The draft, whether it needs a date, and the time of the request.
 * @returns One issue per missing value, empty when the draft may go out.
 */
export function findMockSendingIssues({
  post,
  needsDate,
  now,
  accounts = [],
}: FindMockSendingIssuesParams): ProblemIssue[] {
  const signatures = getNetworkSignatures(accounts);
  const issues: ProblemIssue[] = [];
  if (post.body.trim() === '') {
    issues.push({ field: 'body', code: 'no_text' });
  }
  if (post.networks.length === 0) {
    issues.push({ field: 'account_ids', code: 'no_account' });
  }
  for (const network of post.networks) {
    const count = countSignedCharacters({ text: post.body, network, signatures });
    if (count > NETWORKS[network].characterLimit) {
      issues.push({ field: 'body', code: 'too_long' });
    }
  }
  post.thread.forEach((text, index) => {
    for (const network of post.networks) {
      const isTooLong = countCharacters({ text, network }) > NETWORKS[network].characterLimit;
      if (isTooLong) {
        issues.push({ field: `thread.${String(index)}`, code: 'too_long' });
      }
    }
  });
  (post.mediaIds ?? []).forEach((mediaId, index) => {
    const media = findMockMedia({ mediaId, state: mockMediaState });
    const isUndescribedImage = media?.kind === 'image' && (media.alt_text ?? '').trim() === '';
    if (isUndescribedImage) {
      issues.push({ field: `media.${String(index)}`, code: 'no_alt_text' });
    }
  });
  if (needsDate) {
    const plannedAt = post.scheduledAt === null ? undefined : Date.parse(post.scheduledAt);
    if (plannedAt === undefined) {
      issues.push({ field: 'scheduled_at', code: 'no_date' });
    } else if (plannedAt <= now) {
      issues.push({ field: 'scheduled_at', code: 'past_date' });
    }
  }
  return issues;
}

/** Parameters of {@link sendMockPost}. */
export interface SendMockPostParams {
  /** Draft to send out. */
  post: MockPostSeed;
  /** Planned date of the sending, in UTC: the one of the draft, or now. */
  scheduledAt: string;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/** Parameters of {@link unscheduleMockPost}. */
export interface UnscheduleMockPostParams {
  /** Scheduled or failed post. */
  post: MockPostSeed;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/** Parameters of {@link mapMockTargets}. */
interface MapMockTargetsParams {
  /** Post whose targets change. */
  post: MockPostSeed;
  /** Gives the new state of a target, from its current one. */
  change: (target: MockTargetSeed) => MockTargetSeed;
}

/**
 * Changes how the publishing went on each network of a post, a target not yet tried included.
 *
 * @param params The post and the change.
 * @returns The targets of the post, by network.
 */
function mapMockTargets({ post, change }: MapMockTargetsParams): MockPostSeed['targets'] {
  return Object.fromEntries(
    post.networks.map((network) => [
      network,
      change(post.targets?.[network] ?? MOCK_UNTRIED_TARGET),
    ]),
  );
}

/**
 * Gives a target not yet published back its first try, as a new round of the API does: a failed
 * one is pending again, with the answer of its network. A published one stays as it is.
 *
 * @param target How the publishing went on the account.
 * @returns The target, ready to be tried again.
 */
function restartMockTarget(target: MockTargetSeed): MockTargetSeed {
  if (target.status === 'published') {
    return target;
  }
  return {
    ...target,
    status: 'pending',
    attempts: 0,
    first_attempt_at: null,
    last_attempt_at: null,
  };
}

/**
 * Gives the post back in the drafts, as `unschedule` of the API does: it keeps its date and its
 * accounts, and the accounts not yet published start their tries over.
 *
 * @param params The post and the time of the request.
 * @returns The draft, dated from the request.
 */
export function unscheduleMockPost({ post, now }: UnscheduleMockPostParams): MockPostSeed {
  return {
    ...stampMockChange({ seed: post, now }),
    status: 'draft',
    targets: mapMockTargets({ post, change: restartMockTarget }),
  };
}

/** Parameters of {@link retryMockPost}. */
export interface RetryMockPostParams {
  /** Failed post. */
  post: MockPostSeed;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/**
 * Gives the failed post once sent again. Unlike the API, which schedules it until the queue
 * settles it, the mocks publish its failed accounts at once, at their first new try, so that the
 * failure screen shows « Tout est en ligne ».
 *
 * @param params The post and the time of the request.
 * @returns The published post, dated from the request.
 */
export function retryMockPost({ post, now }: RetryMockPostParams): MockPostSeed {
  const at = new Date(now).toISOString();
  return {
    ...stampMockChange({ seed: post, now }),
    status: 'published',
    targets: mapMockTargets({
      post,
      change: (target) =>
        target.status === 'published'
          ? target
          : {
              status: 'published',
              published_at: at,
              network_answer: null,
              attempts: 1,
              first_attempt_at: at,
              last_attempt_at: at,
            },
    }),
  };
}

/**
 * Gives the draft once sent out: scheduled at its planned date, until the real sending of T13.
 *
 * @param params The draft, the planned date and the time of the request.
 * @returns The scheduled post, dated from the request.
 */
export function sendMockPost({ post, scheduledAt, now }: SendMockPostParams): MockPostSeed {
  return { ...stampMockChange({ seed: post, now }), status: 'scheduled', scheduledAt };
}
