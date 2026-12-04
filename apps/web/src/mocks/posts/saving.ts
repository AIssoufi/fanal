import type { Network, ProblemIssue, RepeatRule } from '../../api/types';
import { MOCK_SOCIAL_ACCOUNTS } from '../accounts/constants';
import { mockMediaState } from '../media/state';
import { findMockMedia } from '../media/utils';
import type { MockPostSeed } from './types';

/** Networks in the order of the design system, which the accounts of a post follow. */
const NETWORK_ORDER: readonly Network[] = ['facebook', 'linkedin', 'youtube', 'tiktok', 'x'];

/** Field of the accounts in the bodies of `POST /posts` and `PATCH /posts/{post_id}`. */
const ACCOUNT_IDS_FIELD = 'account_ids';

/** Field of the media in the bodies of `POST /posts` and `PATCH /posts/{post_id}`. */
const MEDIA_IDS_FIELD = 'media_ids';

/** Values of a post that a body of `POST /posts` or `PATCH /posts/{post_id}` gives. */
export interface MockPostValues {
  /** New title; blank or null clears it. */
  title?: string | null;
  /** New text; null keeps it. */
  body?: string | null;
  /** New planned date, in UTC; null clears it. */
  scheduledAt?: string | null;
  /** Networks of the new accounts; null keeps them. */
  networks?: readonly Network[] | null;
  /** New repetition; null clears it. */
  repeatRule?: RepeatRule | null;
  /** New next messages of the thread, without the blank ones; null keeps them. */
  thread?: readonly string[] | null;
  /** Ids of the new media, each once, in their order; null keeps them. */
  mediaIds?: readonly string[] | null;
}

/** What {@link readMockPostValues} reads from a body: the values, or the issues of a 422. */
export type MockPostValuesResult =
  { values: MockPostValues; issues?: never } | { values?: never; issues: ProblemIssue[] };

/**
 * Tells whether a value is a plain object, such as the JSON body of a request.
 *
 * @param value Any value.
 * @returns Whether it is an object that is not an array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Tells whether a message of a thread is a text with something else than blanks, which the API
 * keeps.
 *
 * @param message Any value of the array.
 * @returns Whether the API stores it.
 */
function isFilledMessage(message: unknown): message is string {
  return typeof message === 'string' && message.trim() !== '';
}

/**
 * Finds the network of each account id, as the API checks that they belong to the workspace.
 *
 * @param accountIds Ids sent by the request.
 * @returns The networks in the order of the design system, each once, or `undefined` when an id
 *   is not an account of Maison Lumen.
 */
export function findMockNetworks(accountIds: readonly unknown[]): Network[] | undefined {
  const networks = new Set<Network>();
  for (const accountId of accountIds) {
    const network = NETWORK_ORDER.find(
      (candidate) => MOCK_SOCIAL_ACCOUNTS[candidate] === accountId,
    );
    if (!network) {
      return undefined;
    }
    networks.add(network);
  }
  return NETWORK_ORDER.filter((network) => networks.has(network));
}

/**
 * Reads the values of a post from the body of a request, as the API does: only the fields given
 * count, a blank title becomes none, each media counts once, and an account or a media that is not
 * one of Maison Lumen answers a 422 `unknown_account` on `account_ids` or `unknown_media` on
 * `media_ids`. The other checks of the API are left out.
 *
 * @param body JSON body of the request.
 * @returns The values given, or the issues of the request.
 */
export function readMockPostValues(body: unknown): MockPostValuesResult {
  if (!isRecord(body)) {
    return { issues: [{ field: 'body', code: 'model_attributes_type' }] };
  }
  const values: MockPostValues = {};
  if ('title' in body) {
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    values.title = title === '' ? null : title;
  }
  if (typeof body.body === 'string' || body.body === null) {
    values.body = body.body;
  }
  if (typeof body.scheduled_at === 'string' || body.scheduled_at === null) {
    values.scheduledAt =
      body.scheduled_at === null ? null : new Date(body.scheduled_at).toISOString();
  }
  if (body.repeat_rule === 'daily' || body.repeat_rule === null) {
    values.repeatRule = body.repeat_rule;
  }
  if (Array.isArray(body.thread)) {
    values.thread = body.thread.filter(isFilledMessage);
  }
  if (Array.isArray(body.account_ids)) {
    const networks = findMockNetworks(body.account_ids);
    if (!networks) {
      return { issues: [{ field: ACCOUNT_IDS_FIELD, code: 'unknown_account' }] };
    }
    values.networks = networks;
  }
  if (Array.isArray(body.media_ids)) {
    const mediaIds = [...new Set<unknown>(body.media_ids)];
    const isKnownMedia = (mediaId: unknown) =>
      findMockMedia({ mediaId, state: mockMediaState }) !== undefined;
    if (!mediaIds.every(isKnownMedia)) {
      return { issues: [{ field: MEDIA_IDS_FIELD, code: 'unknown_media' }] };
    }
    values.mediaIds = mediaIds.filter((mediaId) => typeof mediaId === 'string');
  }
  return { values };
}

/** Parameters of {@link applyMockPostValues}. */
export interface ApplyMockPostValuesParams {
  /** Post as it stands. */
  post: MockPostSeed;
  /** Values that a request gives. */
  values: MockPostValues;
  /** Time of the request, in milliseconds since 1970, which dates the change. */
  now: number;
}

/**
 * Gives a post with the values of a request: a value left out keeps its own, a null body, null
 * accounts, a null thread or null media too, as `PATCH /posts/{post_id}` does.
 *
 * @param params The post, the values and the time of the request.
 * @returns The changed post, dated from the request.
 */
export function applyMockPostValues({ post, values, now }: ApplyMockPostValuesParams) {
  const changed: MockPostSeed = { ...post, changedAt: now };
  if (values.title !== undefined) {
    changed.title = values.title;
  }
  if (typeof values.body === 'string') {
    changed.body = values.body;
  }
  if (values.scheduledAt !== undefined) {
    changed.scheduledAt = values.scheduledAt;
  }
  if (values.networks) {
    changed.networks = values.networks;
  }
  if (values.repeatRule !== undefined) {
    changed.repeatRule = values.repeatRule;
  }
  if (values.thread) {
    changed.thread = [...values.thread];
  }
  if (values.mediaIds) {
    changed.mediaIds = [...values.mediaIds];
  }
  return changed;
}

/** Parameters of {@link newMockPost}. */
export interface NewMockPostParams {
  /** Id of the new post. */
  id: string;
  /** Member who writes it. */
  author: MockPostSeed['author'];
  /** Values that the request gives. */
  values: MockPostValues;
  /** Time of the request, in milliseconds since 1970. */
  now: number;
}

/**
 * Gives a new draft written through the mocks, empty where the request gives no value.
 *
 * @param params The id, the author, the values and the time of the request.
 * @returns The draft, dated from the request.
 */
export function newMockPost({ id, author, values, now }: NewMockPostParams): MockPostSeed {
  const empty: MockPostSeed = {
    id,
    title: null,
    body: '',
    thread: [],
    status: 'draft',
    networks: [],
    author: { ...author },
    scheduledAt: null,
    changedAgoMs: 0,
    createdAt: now,
    repeatRule: null,
  };
  return applyMockPostValues({ post: empty, values, now });
}
