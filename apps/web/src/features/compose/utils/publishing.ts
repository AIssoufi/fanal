import { NETWORKS } from '@fanal/ui';

import type { Network, ProblemIssue } from '../../../api/types';
import { PUBLISH_ISSUE_TEXTS } from '../constants/texts';
import type { ComposeMode } from '../store/types';
import type { NetworkSignatures } from '../types';
import { countSignedCharacters } from './signature';
import { type DescribedMedia, needsAltText } from './media';
import { countTooLongMessages, formatTooLongMessages } from './thread';
import { formatTooLongText, readApiTextExcess, type TextExcess } from './tooLong';

/** Fields of the editor that a post may lack to go out, named as the API names them. */
export type PublishIssueField = 'account_ids' | 'body' | 'media' | 'thread' | 'scheduled_at';

/** Start of the field of a message of the thread in a refusal of the API, `thread.0`. */
const THREAD_FIELD_PREFIX = 'thread.';

/** Code of a refusal of the API for a text too long for a network. */
const TOO_LONG_CODE = 'too_long';

/** Between the networks of the message under the thread, « …pour TikTok, 2 messages… ». */
const THREAD_ISSUE_SEPARATOR = ', ';

/** What a post lacks to go out: one message per field, under that field. */
export type PublishIssues = Partial<Record<PublishIssueField, string>>;

/** Parameters of {@link getPublishIssues}. */
export interface GetPublishIssuesParams {
  /** Text of the post. */
  body: string;
  /** Next messages of the thread, after the text; none for a single post. */
  thread?: readonly string[];
  /** Networks of the chosen accounts. */
  networks: readonly Network[];
  /** Signatures of the chosen accounts, by network, which the text counts; none by default. */
  signatures?: NetworkSignatures;
  /** Media of the post, with their kinds and descriptions; none by default. */
  media?: readonly DescribedMedia[];
  /** Mode chosen in "Programmation": only "Programmer" needs a planned date. */
  mode: ComposeMode;
  /** Moment of the planned date, or `undefined` when the fields hold none. */
  scheduledAt: Date | undefined;
  /** Time of the check. */
  now: Date;
}

/**
 * Lists what a post lacks to go out, as the API checks it (`domain/publishing.py`): an account,
 * a text that fits each network with the signature of its accounts, next messages of its thread
 * that fit each network, a description for each image, and
 * to schedule it a planned date ahead of now. A draft lacks nothing.
 *
 * @param params The post, its mode and the time of the check.
 * @returns One message per field that lacks something; empty when the post may go out.
 */
export function getPublishIssues({
  body,
  thread = [],
  networks,
  signatures,
  media = [],
  mode,
  scheduledAt,
  now,
}: GetPublishIssuesParams): PublishIssues {
  if (mode === 'draft') {
    return {};
  }
  const issues: PublishIssues = {};
  if (networks.length === 0) {
    issues.account_ids = PUBLISH_ISSUE_TEXTS.noAccount;
  }
  const tooLong = networks
    .map((network) => ({
      network,
      excess:
        countSignedCharacters({ text: body, network, signatures }) -
        NETWORKS[network].characterLimit,
    }))
    .filter(({ excess }) => excess > 0);
  if (body.trim() === '') {
    issues.body = PUBLISH_ISSUE_TEXTS.noText;
  } else if (tooLong.length > 0) {
    issues.body = formatTooLongText(tooLong);
  }
  const tooLongThread = networks
    .map((network) => ({ network, count: countTooLongMessages({ messages: thread, network }) }))
    .filter(({ count }) => count > 0)
    .map(formatTooLongMessages);
  if (tooLongThread.length > 0) {
    issues.thread = tooLongThread.join(THREAD_ISSUE_SEPARATOR);
  }
  if (media.some(needsAltText)) {
    issues.media = PUBLISH_ISSUE_TEXTS.noAltText;
  }
  if (mode === 'schedule') {
    const isPast = scheduledAt !== undefined && scheduledAt.getTime() <= now.getTime();
    if (scheduledAt === undefined) {
      issues.scheduled_at = PUBLISH_ISSUE_TEXTS.noDate;
    } else if (isPast) {
      issues.scheduled_at = PUBLISH_ISSUE_TEXTS.pastDate;
    }
  }
  return issues;
}

/** Message of each refusal of `POST /posts/{post_id}/schedule` and `/publish-now`, by code. */
const API_ISSUES: Readonly<Record<string, { field: PublishIssueField; message: string }>> = {
  no_account: { field: 'account_ids', message: PUBLISH_ISSUE_TEXTS.noAccount },
  no_text: { field: 'body', message: PUBLISH_ISSUE_TEXTS.noText },
  [TOO_LONG_CODE]: { field: 'body', message: PUBLISH_ISSUE_TEXTS.tooLongGeneric },
  no_date: { field: 'scheduled_at', message: PUBLISH_ISSUE_TEXTS.noDate },
  past_date: { field: 'scheduled_at', message: PUBLISH_ISSUE_TEXTS.pastDate },
  no_alt_text: { field: 'media', message: PUBLISH_ISSUE_TEXTS.noAltText },
};

/**
 * Reads the refusal of a sending by the API, for a rule that the editor did not check the same
 * way. A message of the thread (`thread.0`) goes under the thread, an image without description
 * (`media.0`) under the media. The first issue of a field wins; an unknown code is left out.
 *
 * @param issues Issues of the problem details, possibly missing.
 * @returns One message per field.
 */
export function readApiPublishIssues(issues: readonly ProblemIssue[] | undefined): PublishIssues {
  const read: PublishIssues = {};
  const bodyExcesses: TextExcess[] = [];
  const threadExcesses: TextExcess[] = [];
  for (const issue of issues ?? []) {
    const { field, code } = issue;
    const known = Object.hasOwn(API_ISSUES, code) ? API_ISSUES[code] : undefined;
    if (!known) {
      continue;
    }
    const isThreadMessage = typeof field === 'string' && field.startsWith(THREAD_FIELD_PREFIX);
    const target = isThreadMessage ? 'thread' : known.field;
    read[target] ??= known.message;
    const excess = code === TOO_LONG_CODE ? readApiTextExcess(issue) : undefined;
    if (excess) {
      (isThreadMessage ? threadExcesses : bodyExcesses).push(excess);
    }
  }
  const isBodyTooLong = read.body === PUBLISH_ISSUE_TEXTS.tooLongGeneric;
  if (isBodyTooLong && bodyExcesses.length > 0) {
    read.body = formatTooLongText(bodyExcesses);
  }
  if (threadExcesses.length > 0) {
    read.thread = formatTooLongThread(threadExcesses);
  }
  return read;
}

/**
 * Writes how many messages of a thread pass the limit of each network, from the refusals of the
 * API, as the editor writes it.
 *
 * @param excesses One excess per message and network, in the order of the refusal.
 * @returns "1 message trop long pour TikTok, 2 messages trop longs pour X".
 */
function formatTooLongThread(excesses: readonly TextExcess[]): string {
  const counts = new Map<Network, number>();
  for (const { network } of excesses) {
    counts.set(network, (counts.get(network) ?? 0) + 1);
  }
  return [...counts]
    .map(([network, count]) => formatTooLongMessages({ network, count }))
    .join(THREAD_ISSUE_SEPARATOR);
}

/**
 * Tells whether a post lacks something to go out.
 *
 * @param issues What it lacks, by field.
 * @returns Whether a field holds a message.
 */
export function hasPublishIssues(issues: PublishIssues): boolean {
  return Object.keys(issues).length > 0;
}
