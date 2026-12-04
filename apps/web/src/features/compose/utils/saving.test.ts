import { describe, expect, it } from 'vitest';

import { getPost } from '../../../api/posts';
import { MOCK_SOCIAL_ACCOUNTS } from '../../../mocks/accounts/constants';
import { MOCK_POST_SEEDS } from '../../../mocks/posts/constants';
import { openTestSession } from '../../../test/session';
import type { ComposeDraft } from '../store/types';
import { hasUnsavedChanges, saveDraft, toDraftValues } from './saving';

/** Time zone of the tests, Paris, an hour ahead of UTC in winter. */
const TIME_ZONE = 'Europe/Paris';

/** Draft of the tests, never saved. */
const NEW_DRAFT: ComposeDraft = {
  ownerId: 'camille',
  postId: null,
  body: 'Nos suspensions arrivent jeudi.',
  thread: [],
  accountIds: [MOCK_SOCIAL_ACCOUNTS.x],
  mediaIds: [],
  mode: 'schedule',
  scheduledDate: '',
  scheduledTime: '09:00',
  repeat: false,
  revision: 1,
  savedRevision: 0,
};

/** Id of the draft "Live depuis l’atelier" of the mocks. */
const LIVE_ID = MOCK_POST_SEEDS[1]?.id ?? '';

describe('toDraftValues', () => {
  it('sends the planned date in UTC and the repetition', () => {
    expect(
      toDraftValues({
        draft: { ...NEW_DRAFT, scheduledDate: '2026-12-10', scheduledTime: '09:30', repeat: true },
        timeZone: TIME_ZONE,
      }),
    ).toEqual({
      body: NEW_DRAFT.body,
      thread: [],
      account_ids: [MOCK_SOCIAL_ACCOUNTS.x],
      media_ids: [],
      scheduled_at: '2026-12-10T08:30:00.000Z',
      repeat_rule: 'daily',
    });
  });

  it('sends no planned date while the fields hold none', () => {
    expect(toDraftValues({ draft: NEW_DRAFT, timeZone: TIME_ZONE })).toMatchObject({
      scheduled_at: null,
      repeat_rule: null,
    });
    expect(
      toDraftValues({
        draft: { ...NEW_DRAFT, scheduledDate: '2026-12-10', scheduledTime: '' },
        timeZone: TIME_ZONE,
      }).scheduled_at,
    ).toBeNull();
  });

  it('copies the accounts, the media and the thread, so that a later change leaves the request alone', () => {
    const draft = { ...NEW_DRAFT, thread: ['Réponse 1', 'Réponse 2'], mediaIds: ['oven', 'lamp'] };
    const values = toDraftValues({ draft, timeZone: TIME_ZONE });

    expect(values.account_ids).not.toBe(draft.accountIds);
    expect(values.media_ids).toEqual(['oven', 'lamp']);
    expect(values.media_ids).not.toBe(draft.mediaIds);
    expect(values.thread).toEqual(['Réponse 1', 'Réponse 2']);
    expect(values.thread).not.toBe(draft.thread);
  });
});

describe('saveDraft', () => {
  it('writes a new draft on its first saving', async () => {
    openTestSession();

    const post = await saveDraft({
      draft: { ...NEW_DRAFT, scheduledDate: '2026-12-10', scheduledTime: '09:30', repeat: true },
      timeZone: TIME_ZONE,
    });

    expect(post).toMatchObject({
      status: 'draft',
      body: NEW_DRAFT.body,
      title: null,
      scheduled_at: '2026-12-10T08:30:00.000Z',
      repeat_rule: 'daily',
    });
    expect(post.targets.map(({ network }) => network)).toEqual(['x']);
  });

  it('saves the thread without its blank messages, then removes it', async () => {
    openTestSession();

    const post = await saveDraft({
      draft: { ...NEW_DRAFT, thread: ['Réponse 1', '  ', 'Réponse 2'] },
      timeZone: TIME_ZONE,
    });
    const single = await saveDraft({
      draft: { ...NEW_DRAFT, postId: post.id, thread: [] },
      timeZone: TIME_ZONE,
    });

    expect(post.thread).toEqual(['Réponse 1', 'Réponse 2']);
    expect(single.thread).toEqual([]);
  });

  it('changes the text and the accounts of a saved draft, and keeps its title', async () => {
    openTestSession();

    await saveDraft({
      draft: { ...NEW_DRAFT, postId: LIVE_ID, body: 'Repris.', accountIds: [] },
      timeZone: TIME_ZONE,
    });

    await expect(getPost(LIVE_ID)).resolves.toMatchObject({
      title: 'Live depuis l’atelier',
      body: 'Repris.',
      targets: [],
    });
  });

  it('throws the refusal of the API', async () => {
    openTestSession();

    await expect(
      saveDraft({ draft: { ...NEW_DRAFT, postId: 'parti' }, timeZone: TIME_ZONE }),
    ).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('hasUnsavedChanges', () => {
  it('needs a saving for a draft never saved, even untouched', () => {
    expect(hasUnsavedChanges({ ...NEW_DRAFT, revision: 0 })).toBe(true);
  });

  it('needs a saving while changes wait', () => {
    expect(
      hasUnsavedChanges({ ...NEW_DRAFT, postId: 'post-1', revision: 3, savedRevision: 2 }),
    ).toBe(true);
  });

  it('needs none once the last change is saved, or without a draft', () => {
    expect(
      hasUnsavedChanges({ ...NEW_DRAFT, postId: 'post-1', revision: 2, savedRevision: 2 }),
    ).toBe(false);
    expect(hasUnsavedChanges(null)).toBe(false);
  });
});
