import { beforeEach, describe, expect, it, vi } from 'vitest';

import { composeDraftStore } from './composeDraftStore';
import { COMPOSE_DRAFT_STORAGE_KEY } from './constants';

/** Id of the user of the tests. */
const OWNER_ID = 'camille';

/** Saved post of the tests. */
const POST = { id: 'post-1', body: 'Bonjour', accountIds: ['x', 'facebook'] };

/**
 * Gives the draft in progress, which a test expects.
 *
 * @returns The draft of the store.
 */
function currentDraft() {
  const { draft } = composeDraftStore.getState();
  if (!draft) {
    throw new Error('No draft in progress.');
  }
  return draft;
}

beforeEach(() => {
  composeDraftStore.getState().clearDraft();
});

describe('composeDraftStore', () => {
  it('starts an empty draft with nothing to save', () => {
    composeDraftStore.getState().startDraft({ ownerId: OWNER_ID });

    expect(currentDraft()).toEqual({
      ownerId: OWNER_ID,
      postId: null,
      body: '',
      thread: [],
      accountIds: [],
      mediaIds: [],
      mode: 'schedule',
      scheduledDate: '',
      scheduledTime: '09:00',
      repeat: false,
      revision: 0,
      savedRevision: 0,
    });
  });

  it('resumes a saved post without changing it', () => {
    composeDraftStore.getState().startDraft({ ownerId: OWNER_ID, post: POST });

    expect(currentDraft()).toMatchObject({ postId: 'post-1', body: 'Bonjour', revision: 0 });
    expect(currentDraft()).toMatchObject({ scheduledDate: '', scheduledTime: '09:00' });
    expect(currentDraft().accountIds).not.toBe(POST.accountIds);
  });

  it('resumes a copy of the media of a saved post, in their order', () => {
    const mediaIds = ['oven', 'lamp'];
    composeDraftStore.getState().startDraft({ ownerId: OWNER_ID, post: { ...POST, mediaIds } });

    expect(currentDraft().mediaIds).toEqual(['oven', 'lamp']);
    expect(currentDraft().mediaIds).not.toBe(mediaIds);
  });

  it('changes the media in their order, one change even with the same media', () => {
    const store = composeDraftStore.getState();
    store.startDraft({ ownerId: OWNER_ID });
    const mediaIds = ['oven', 'lamp'];

    store.changeMedia(mediaIds);
    store.changeMedia(['oven', 'lamp']);

    expect(currentDraft()).toMatchObject({ mediaIds: ['oven', 'lamp'], revision: 2 });
    expect(currentDraft().mediaIds).not.toBe(mediaIds);
    store.changeMedia([]);
    expect(currentDraft()).toMatchObject({ mediaIds: [], revision: 3 });
  });

  it('resumes a copy of the thread of a saved post', () => {
    const thread = ['Réponse 1', 'Réponse 2'];
    composeDraftStore.getState().startDraft({ ownerId: OWNER_ID, post: { ...POST, thread } });

    expect(currentDraft().thread).toEqual(thread);
    expect(currentDraft().thread).not.toBe(thread);
  });

  it('changes the text and the thread at once, as one change', () => {
    const store = composeDraftStore.getState();
    store.startDraft({ ownerId: OWNER_ID, post: POST });
    const thread = ['Réponse 1'];

    store.changeThread({ body: 'Message principal', thread });
    store.changeThread({ body: 'Seul', thread: [] });

    expect(currentDraft()).toMatchObject({ body: 'Seul', thread: [], revision: 2 });
    store.changeThread({ body: 'Fil', thread });
    expect(currentDraft().thread).not.toBe(thread);
  });

  it('resumes the planned date and the repetition of a saved post', () => {
    composeDraftStore.getState().startDraft({
      ownerId: OWNER_ID,
      post: { ...POST, scheduledDate: '2026-12-10', scheduledTime: '09:30', repeat: true },
    });

    expect(currentDraft()).toMatchObject({
      mode: 'schedule',
      scheduledDate: '2026-12-10',
      scheduledTime: '09:30',
      repeat: true,
      revision: 0,
    });
  });

  it('counts each change of the planned date and of the repetition, not of the mode', () => {
    const store = composeDraftStore.getState();
    store.startDraft({ ownerId: OWNER_ID });

    store.changeMode('now');
    store.changeScheduledDate('2026-12-10');
    store.changeScheduledTime('09:30');
    store.changeRepeat(true);
    store.changeScheduledDate('');

    expect(currentDraft()).toMatchObject({
      mode: 'now',
      scheduledDate: '',
      scheduledTime: '09:30',
      repeat: true,
      revision: 4,
    });
  });

  it('counts each change of the text and of the accounts', () => {
    const store = composeDraftStore.getState();
    store.startDraft({ ownerId: OWNER_ID });

    store.changeBody('Nos suspensions');
    store.toggleAccount('x');
    store.toggleAccount('linkedin');
    store.toggleAccount('x');

    expect(currentDraft()).toMatchObject({
      body: 'Nos suspensions',
      accountIds: ['linkedin'],
      revision: 4,
      savedRevision: 0,
    });
  });

  it('changes nothing without a draft in progress', () => {
    const store = composeDraftStore.getState();

    store.changeBody('Perdu');
    store.changeThread({ body: 'Perdu', thread: ['Perdu'] });
    store.toggleAccount('x');
    store.changeMode('draft');
    store.changeScheduledDate('2026-12-10');
    store.changeScheduledTime('09:30');
    store.changeRepeat(true);
    store.markSaved({ postId: 'post-1', revision: 1 });

    expect(composeDraftStore.getState().draft).toBeNull();
  });

  it('keeps the id of the first saving and the last revision saved', () => {
    const store = composeDraftStore.getState();
    store.startDraft({ ownerId: OWNER_ID });
    store.changeBody('A');
    store.changeBody('AB');

    store.markSaved({ postId: 'post-1', revision: 2 });
    store.markSaved({ postId: 'post-1', revision: 1 });

    expect(currentDraft()).toMatchObject({ postId: 'post-1', revision: 2, savedRevision: 2 });
  });

  it('ignores the saving of another post', () => {
    const store = composeDraftStore.getState();
    store.startDraft({ ownerId: OWNER_ID, post: POST });
    store.changeBody('Autre');

    store.markSaved({ postId: 'post-2', revision: 1 });

    expect(currentDraft()).toMatchObject({ postId: 'post-1', savedRevision: 0 });
  });

  it('keeps the draft in the storage of the tab, and forgets it once cleared', () => {
    const store = composeDraftStore.getState();
    store.startDraft({ ownerId: OWNER_ID });
    store.changeBody('Gardé');

    expect(sessionStorage.getItem(COMPOSE_DRAFT_STORAGE_KEY)).toContain('Gardé');
    expect(localStorage.getItem(COMPOSE_DRAFT_STORAGE_KEY)).toBeNull();

    store.clearDraft();

    expect(sessionStorage.getItem(COMPOSE_DRAFT_STORAGE_KEY)).not.toContain('Gardé');
  });

  it('drops a draft stored by an older version', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    sessionStorage.setItem(
      COMPOSE_DRAFT_STORAGE_KEY,
      JSON.stringify({ state: { draft: { ownerId: OWNER_ID, body: 'Ancien' } }, version: 2 }),
    );

    await composeDraftStore.persist.rehydrate();

    expect(composeDraftStore.getState().draft).toBeNull();
    expect(errors).not.toHaveBeenCalled();
  });
});
