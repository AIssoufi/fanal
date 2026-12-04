import { beforeEach, describe, expect, it } from 'vitest';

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
      accountIds: [],
      revision: 0,
      savedRevision: 0,
    });
  });

  it('resumes a saved post without changing it', () => {
    composeDraftStore.getState().startDraft({ ownerId: OWNER_ID, post: POST });

    expect(currentDraft()).toMatchObject({ postId: 'post-1', body: 'Bonjour', revision: 0 });
    expect(currentDraft().accountIds).not.toBe(POST.accountIds);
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
    store.toggleAccount('x');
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
});
