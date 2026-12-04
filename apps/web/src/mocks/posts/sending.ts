import { NETWORKS } from '@fanal/ui';

import type { ProblemIssue } from '../../api/types';
import { countCharacters } from '../../features/compose/utils/characterCount';
import { mockMediaState } from '../media/state';
import { findMockMedia } from '../media/utils';
import type { MockPostSeed } from './types';

/** Parameters of {@link findMockSendingIssues}. */
export interface FindMockSendingIssuesParams {
  /** Draft to send out. */
  post: MockPostSeed;
  /** Whether the sending needs a planned date ahead of now: to schedule, not to publish now. */
  needsDate: boolean;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/**
 * Lists what a draft lacks to go out, in the order of the API (`domain/publishing.py`): a text,
 * an account, messages that fit each network (with the counting of the editor), a description for
 * each image, and to schedule it a planned date ahead of now.
 *
 * @param params The draft, whether it needs a date, and the time of the request.
 * @returns One issue per missing value, empty when the draft may go out.
 */
export function findMockSendingIssues({
  post,
  needsDate,
  now,
}: FindMockSendingIssuesParams): ProblemIssue[] {
  const issues: ProblemIssue[] = [];
  if (post.body.trim() === '') {
    issues.push({ field: 'body', code: 'no_text' });
  }
  if (post.networks.length === 0) {
    issues.push({ field: 'account_ids', code: 'no_account' });
  }
  const messages = [
    { field: 'body', text: post.body },
    ...post.thread.map((text, index) => ({ field: `thread.${String(index)}`, text })),
  ];
  for (const { field, text } of messages) {
    for (const network of post.networks) {
      const isTooLong = countCharacters({ text, network }) > NETWORKS[network].characterLimit;
      if (isTooLong) {
        issues.push({ field, code: 'too_long' });
      }
    }
  }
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

/**
 * Gives the post back in the drafts, as `unschedule` of the API does: it keeps its date and its
 * accounts.
 *
 * @param params The post and the time of the request.
 * @returns The draft, dated from the request.
 */
export function unscheduleMockPost({ post, now }: UnscheduleMockPostParams): MockPostSeed {
  return { ...post, status: 'draft', changedAt: now };
}

/**
 * Gives the draft once sent out: scheduled at its planned date, until the real sending of T13.
 *
 * @param params The draft, the planned date and the time of the request.
 * @returns The scheduled post, dated from the request.
 */
export function sendMockPost({ post, scheduledAt, now }: SendMockPostParams): MockPostSeed {
  return { ...post, status: 'scheduled', scheduledAt, changedAt: now };
}
