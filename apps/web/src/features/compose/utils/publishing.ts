import { NETWORKS } from '@fanal/ui';

import { APP_LOCALE } from '../../../constants/locale';
import type { Network, ProblemIssue } from '../../../api/types';
import { PUBLISH_ISSUE_TEXTS } from '../constants/texts';
import type { ComposeMode } from '../store/types';
import type { NetworkSignatures } from '../types';
import { countSignedCharacters } from './signature';
import { type DescribedMedia, needsAltText } from './media';
import { countTooLongMessages, formatTooLongMessages } from './thread';

/** Fields of the editor that a post may lack to go out, named as the API names them. */
export type PublishIssueField = 'account_ids' | 'body' | 'media' | 'thread' | 'scheduled_at';

/** Start of the field of a message of the thread in a refusal of the API, `thread.0`. */
const THREAD_FIELD_PREFIX = 'thread.';

/** What a post lacks to go out: one message per field, under that field. */
export type PublishIssues = Partial<Record<PublishIssueField, string>>;

/** Writer of the numbers of a too long text, "3 000" as the counters write them. */
const numberFormat = new Intl.NumberFormat(APP_LOCALE);

/** Parameters of {@link formatTooLongMessage}. */
export interface FormatTooLongMessageParams {
  /** Network whose limit the text passes. */
  network: Network;
  /** Characters of the text on that network. */
  count: number;
}

/**
 * Writes the message of a text too long for a network, after the field error of the
 * SystemFeedback mockup.
 *
 * @param params The network and the count of the text.
 * @returns "Sur X, 292 / 280 : retirez 12 caractères ou découpez le texte en fil."
 */
export function formatTooLongMessage({ network, count }: FormatTooLongMessageParams): string {
  const { name, characterLimit } = NETWORKS[network];
  const excess = count - characterLimit;
  const unit = excess === 1 ? PUBLISH_ISSUE_TEXTS.oneCharacter : PUBLISH_ISSUE_TEXTS.manyCharacters;
  const counter = `${numberFormat.format(count)} / ${numberFormat.format(characterLimit)}`;
  const removal = `${PUBLISH_ISSUE_TEXTS.tooLongRemove} ${numberFormat.format(excess)} ${unit}`;
  return `${PUBLISH_ISSUE_TEXTS.tooLongStart} ${name}, ${counter} : ${removal} ${PUBLISH_ISSUE_TEXTS.tooLongEnd}`;
}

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
      count: countSignedCharacters({ text: body, network, signatures }),
    }))
    .filter(({ network, count }) => count > NETWORKS[network].characterLimit)
    .map(formatTooLongMessage);
  if (body.trim() === '') {
    issues.body = PUBLISH_ISSUE_TEXTS.noText;
  } else if (tooLong.length > 0) {
    issues.body = tooLong.join(' ');
  }
  const tooLongThread = networks
    .map((network) => ({ network, count: countTooLongMessages({ messages: thread, network }) }))
    .filter(({ count }) => count > 0)
    .map(formatTooLongMessages);
  if (tooLongThread.length > 0) {
    issues.thread = tooLongThread.join(', ');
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
  too_long: { field: 'body', message: PUBLISH_ISSUE_TEXTS.tooLongGeneric },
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
  for (const { field, code } of issues ?? []) {
    const known = Object.hasOwn(API_ISSUES, code) ? API_ISSUES[code] : undefined;
    if (!known) {
      continue;
    }
    const isThreadMessage = typeof field === 'string' && field.startsWith(THREAD_FIELD_PREFIX);
    const target = isThreadMessage ? 'thread' : known.field;
    read[target] ??= known.message;
  }
  return read;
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
