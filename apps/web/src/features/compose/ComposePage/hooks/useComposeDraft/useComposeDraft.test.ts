import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../../../api/session/store';
import { DEMO_ACCOUNT } from '../../../../../mocks/auth/constants';
import { MOCK_POST_SEEDS } from '../../../../../mocks/posts/constants';
import { createQueryWrapper } from '../../../../../test/query';
import { buildSessionResponse, openTestSession } from '../../../../../test/session';
import { composeDraftStore } from '../../../store/composeDraftStore';
import { useComposeDraft, type UseComposeDraftParams } from './useComposeDraft';

/** The draft "Bonne année 2027" of the mocks, on four accounts. */
const NEW_YEAR = MOCK_POST_SEEDS[3];

/** The scheduled post "Ouverture du week-end" of the mocks. */
const SCHEDULED = MOCK_POST_SEEDS[4];

/**
 * Renders the hook for a signed-in user.
 *
 * @param params The post of the address.
 * @returns The hook.
 */
function renderComposeDraft(params?: UseComposeDraftParams) {
  return renderHook(() => useComposeDraft(params), { wrapper: createQueryWrapper() });
}

describe('useComposeDraft', () => {
  it('starts an empty draft of the user for a new post', () => {
    openTestSession();

    const { result } = renderComposeDraft();

    expect(result.current.draft).toMatchObject({
      ownerId: DEMO_ACCOUNT.id,
      postId: null,
      body: '',
      accountIds: [],
    });
    expect(result.current).toMatchObject({ isEditable: true, isMissing: false });
  });

  it('goes on with the unsaved text that the user left', () => {
    openTestSession();
    composeDraftStore.getState().startDraft({ ownerId: DEMO_ACCOUNT.id });
    composeDraftStore.getState().changeBody('Pas encore enregistré');

    const { result } = renderComposeDraft();

    expect(result.current.draft?.body).toBe('Pas encore enregistré');
  });

  it('starts afresh over a saved draft, or the text of another user', () => {
    openTestSession();
    const store = composeDraftStore.getState();
    store.startDraft({
      ownerId: DEMO_ACCOUNT.id,
      post: { id: 'post-1', body: 'A', accountIds: [] },
    });

    const first = renderComposeDraft();
    expect(first.result.current.draft).toMatchObject({ postId: null, body: '' });
    first.unmount();

    store.startDraft({ ownerId: 'quelquun-dautre' });
    store.changeBody('Secret');
    const second = renderComposeDraft();
    expect(second.result.current.draft).toMatchObject({ ownerId: DEMO_ACCOUNT.id, body: '' });
  });

  it('keeps the draft that the autosave writes on the screen of a new post', () => {
    openTestSession();
    const { result } = renderComposeDraft();

    act(() => {
      composeDraftStore.getState().changeBody('Écrit');
      composeDraftStore.getState().markSaved({ postId: 'post-ecrit', revision: 1 });
    });

    expect(result.current.draft).toMatchObject({ postId: 'post-ecrit', body: 'Écrit' });
  });

  it('starts an empty draft once the one of a new post is sent and forgotten', () => {
    openTestSession();
    const { result } = renderComposeDraft();
    act(() => {
      composeDraftStore.getState().changeBody('Envoyé');
      composeDraftStore.getState().markSaved({ postId: 'post-envoye', revision: 1 });
    });

    act(() => {
      composeDraftStore.getState().clearDraft();
    });

    expect(result.current.draft).toMatchObject({ postId: null, body: '', revision: 0 });
  });

  it('resumes the planned date of a saved post on the clock of the user', async () => {
    openTestSession();

    const { result } = renderComposeDraft({ postId: MOCK_POST_SEEDS[1]?.id });

    await waitFor(() => {
      expect(result.current.draft).toMatchObject({
        scheduledDate: '2026-12-17',
        scheduledTime: '17:30',
        repeat: false,
      });
    });
  });

  it('resumes a saved post from the API', async () => {
    openTestSession();

    const { result } = renderComposeDraft({ postId: NEW_YEAR?.id });

    expect(result.current.draft).toBeNull();
    await waitFor(() => {
      expect(result.current.draft?.body).toBe(NEW_YEAR?.body);
    });
    expect(result.current.draft).toMatchObject({ postId: NEW_YEAR?.id, revision: 0 });
    expect(result.current.draft?.accountIds).toHaveLength(4);
  });

  it('keeps the unsaved changes of the post of the address', async () => {
    openTestSession();
    const store = composeDraftStore.getState();
    store.startDraft({
      ownerId: DEMO_ACCOUNT.id,
      post: { id: NEW_YEAR?.id ?? '', body: 'Ancien', accountIds: [] },
    });
    store.changeBody('Changé ici');

    const { result } = renderComposeDraft({ postId: NEW_YEAR?.id });

    expect(result.current.draft?.body).toBe('Changé ici');
    await waitFor(() => {
      expect(result.current.isEditable).toBe(true);
    });
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    expect(result.current.draft?.body).toBe('Changé ici');
  });

  it('tells a post that does not exist', async () => {
    openTestSession();

    const { result } = renderComposeDraft({ postId: 'inconnu' });

    await waitFor(() => {
      expect(result.current.isMissing).toBe(true);
    });
    expect(result.current.draft).toBeNull();
  });

  it('lets no change happen on a post that left the drafts', async () => {
    openTestSession();

    const { result } = renderComposeDraft({ postId: SCHEDULED?.id });

    await waitFor(() => {
      expect(result.current.draft?.postId).toBe(SCHEDULED?.id);
    });
    expect(result.current.isEditable).toBe(false);
  });

  it('lets a viewer read without changing', () => {
    sessionStore.getState().openSession({
      response: buildSessionResponse({ workspace: { ...DEMO_ACCOUNT.workspace, role: 'viewer' } }),
    });

    const { result } = renderComposeDraft();

    expect(result.current.isEditable).toBe(false);
    expect(result.current.draft).not.toBeNull();
  });

  it('shows no draft without a session', () => {
    const { result } = renderComposeDraft();

    expect(result.current.draft).toBeNull();
    expect(composeDraftStore.getState().draft).toBeNull();
  });
});
