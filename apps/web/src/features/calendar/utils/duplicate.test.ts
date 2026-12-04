import { describe, expect, it } from 'vitest';

import type { PostResponse } from '../../../api/types';
import { MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { CAMILLE } from '../../../mocks/posts/constants';
import { toMockPost } from '../../../mocks/posts/utils';
import { toDuplicateRequest } from './duplicate';

/** A media of the library of the mocks. */
const MEDIA_ID = '7c1e0a52-0001-4b6d-8e2f-3a4b5c6d7e8f';

/** « Coulisses de l’atelier », published on Facebook and LinkedIn, given a thread and a media. */
const POST: PostResponse = toMockPost({
  seed: {
    author: CAMILLE,
    changedAgoMs: 0,
    id: '3f0a1b2c-0007-4d5e-9f60-718293a4b5c6',
    title: 'Coulisses de l’atelier',
    body: 'Une journée à l’atelier.',
    thread: ['Le four.', 'La canne.'],
    status: 'published',
    networks: ['facebook', 'linkedin'],
    scheduledAt: '2026-12-01T08:30:00Z',
    repeatRule: 'daily',
    mediaIds: [MEDIA_ID],
  },
  now: Date.parse('2026-12-03T08:00:00Z'),
});

describe('toDuplicateRequest', () => {
  it('copies the title, the text, the thread, the accounts and the media', () => {
    expect(toDuplicateRequest(POST)).toEqual({
      title: 'Coulisses de l’atelier',
      body: 'Une journée à l’atelier.',
      thread: ['Le four.', 'La canne.'],
      account_ids: [MOCK_SOCIAL_ACCOUNTS.facebook, MOCK_SOCIAL_ACCOUNTS.linkedin],
      media_ids: [MEDIA_ID],
    });
  });

  it('leaves out the planned date and the repetition', () => {
    const request = toDuplicateRequest(POST);

    expect(request).not.toHaveProperty('scheduled_at');
    expect(request).not.toHaveProperty('repeat_rule');
  });

  it('copies a post without a title, a text, a thread, an account nor a media', () => {
    const request = toDuplicateRequest({
      ...POST,
      title: null,
      body: '',
      thread: [],
      targets: [],
      media: [],
    });

    expect(request).toEqual({ title: null, body: '', thread: [], account_ids: [], media_ids: [] });
  });

  it('gives a thread of its own, which a change of the copy leaves untouched', () => {
    const request = toDuplicateRequest(POST);

    request.thread?.push('Encore.');

    expect(POST.thread).toEqual(['Le four.', 'La canne.']);
  });
});
