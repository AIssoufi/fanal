import { describe, expect, it } from 'vitest';

import { mockAccountOn } from '../../test/accounts';
import { MOCK_NO_SETTINGS } from '../accounts/constants';
import { MOCK_MEDIA_SEEDS } from '../media/constants';
import { MOCK_POST_SEEDS, MOCK_X_REFUSAL } from './constants';
import { findMockSendingIssues, retryMockPost, sendMockPost, unscheduleMockPost } from './sending';
import type { MockPostSeed } from './types';

/** Time of the requests, before the planned dates of the drafts of the mocks. */
const NOW = Date.parse('2026-12-04T09:00:00Z');

/**
 * Gives the draft "Live depuis l’atelier", on YouTube and TikTok, planned on 17 December.
 *
 * @returns The seed of the draft.
 */
function liveDraft(): MockPostSeed {
  const seed = MOCK_POST_SEEDS[1];
  if (!seed) {
    throw new Error('No seed.');
  }
  return seed;
}

/** The draft "Live depuis l’atelier". */
const LIVE = liveDraft();

/** The post "Ouverture du week-end" that failed on X, as the PublishFailed mockup shows it. */
const FAILED = MOCK_POST_SEEDS.find(({ status }) => status === 'failed') ?? LIVE;

describe('findMockSendingIssues', () => {
  it('finds nothing missing in a draft that may go out', () => {
    expect(findMockSendingIssues({ post: LIVE, needsDate: true, now: NOW })).toEqual([]);
  });

  it('lists each missing value in the order of the API', () => {
    const empty = { ...LIVE, body: ' ', networks: [], scheduledAt: null };

    expect(findMockSendingIssues({ post: empty, needsDate: true, now: NOW })).toEqual([
      { field: 'body', code: 'no_text' },
      { field: 'account_ids', code: 'no_account' },
      { field: 'scheduled_at', code: 'no_date' },
    ]);
  });

  it('tells each message too long for each network', () => {
    const long = {
      ...LIVE,
      body: 'a'.repeat(281),
      thread: ['b'.repeat(2201)],
      networks: ['tiktok', 'x'],
    } satisfies MockPostSeed;

    expect(findMockSendingIssues({ post: long, needsDate: false, now: NOW })).toEqual([
      { field: 'body', code: 'too_long' },
      { field: 'thread.0', code: 'too_long' },
      { field: 'thread.0', code: 'too_long' },
    ]);
  });

  it('counts the signature of each account of the text, not of the thread', () => {
    const accounts = [
      { ...mockAccountOn('x'), settings: { ...MOCK_NO_SETTINGS, signature: 'Lumen' } },
    ];
    const post = {
      ...LIVE,
      body: 'a'.repeat(280 - 7),
      thread: ['b'.repeat(280)],
      networks: ['x'],
    } satisfies MockPostSeed;

    expect(findMockSendingIssues({ post, needsDate: false, now: NOW, accounts })).toEqual([]);
    expect(
      findMockSendingIssues({
        post: { ...post, body: `${post.body}a` },
        needsDate: false,
        now: NOW,
        accounts,
      }),
    ).toEqual([{ field: 'body', code: 'too_long' }]);
    expect(
      findMockSendingIssues({
        post: { ...post, body: `${post.body}a` },
        needsDate: false,
        now: NOW,
      }),
    ).toEqual([]);
  });

  it('asks a description for each image, not for a video nor an unknown media', () => {
    const [lamp, oven, , , , , video] = MOCK_MEDIA_SEEDS;
    const ids = [lamp?.id, oven?.id, video?.id, 'inconnu', oven?.id];
    const illustrated = { ...LIVE, mediaIds: ids.map((id) => id ?? '') };

    expect(findMockSendingIssues({ post: illustrated, needsDate: false, now: NOW })).toEqual([
      { field: 'media.1', code: 'no_alt_text' },
      { field: 'media.4', code: 'no_alt_text' },
    ]);
  });

  it('refuses a planned date that is not ahead of now, to schedule only', () => {
    const past = { ...LIVE, scheduledAt: new Date(NOW).toISOString() };

    expect(findMockSendingIssues({ post: past, needsDate: true, now: NOW })).toEqual([
      { field: 'scheduled_at', code: 'past_date' },
    ]);
    expect(findMockSendingIssues({ post: past, needsDate: false, now: NOW })).toEqual([]);
  });
});

describe('sendMockPost', () => {
  it('schedules the draft at the date given, dated from the request', () => {
    expect(
      sendMockPost({ post: LIVE, scheduledAt: '2026-12-17T16:30:00Z', now: NOW }),
    ).toMatchObject({
      id: LIVE.id,
      status: 'scheduled',
      scheduledAt: '2026-12-17T16:30:00Z',
      changedAt: NOW,
    });
  });
});

describe('unscheduleMockPost', () => {
  it('takes a scheduled post back to the drafts, with its date and networks', () => {
    const scheduled = { ...LIVE, status: 'scheduled' as const };

    expect(unscheduleMockPost({ post: scheduled, now: NOW })).toMatchObject({
      ...LIVE,
      status: 'draft',
      changedAt: NOW,
    });
  });

  it('starts the tries of a failed account over, and keeps the answer of its network', () => {
    const draft = unscheduleMockPost({ post: FAILED, now: NOW });

    expect(draft.targets?.x).toEqual({
      status: 'pending',
      published_at: null,
      network_answer: MOCK_X_REFUSAL,
      attempts: 0,
      first_attempt_at: null,
      last_attempt_at: null,
    });
    expect(draft.targets?.facebook).toEqual(FAILED.targets?.facebook);
  });
});

describe('retryMockPost', () => {
  it('publishes the failed accounts at once, and leaves the published ones', () => {
    const post = retryMockPost({ post: FAILED, now: NOW });

    expect(post).toMatchObject({ status: 'published', changedAt: NOW });
    expect(post.targets?.x).toEqual({
      status: 'published',
      published_at: '2026-12-04T09:00:00.000Z',
      network_answer: null,
      attempts: 1,
      first_attempt_at: '2026-12-04T09:00:00.000Z',
      last_attempt_at: '2026-12-04T09:00:00.000Z',
    });
    expect(post.targets?.facebook).toEqual(FAILED.targets?.facebook);
  });
});
