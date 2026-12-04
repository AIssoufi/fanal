import { createJSONStorage, persist } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';

import {
  COMPOSE_DRAFT_STORAGE_KEY,
  COMPOSE_DRAFT_STORAGE_VERSION,
  DEFAULT_COMPOSE_MODE,
  DEFAULT_SCHEDULED_TIME,
} from './constants';
import type { ComposeDraft, ComposeDraftState } from './types';

/**
 * Gives the draft with one more change, which the autosave will send.
 *
 * @param draft Draft in progress.
 * @param changes Values that change.
 * @returns The changed draft.
 */
function withChange(draft: ComposeDraft, changes: Partial<ComposeDraft>): ComposeDraft {
  return { ...draft, ...changes, revision: draft.revision + 1 };
}

/**
 * Draft in progress in the editor. It lives in the storage of the tab (`sessionStorage`), so the
 * text survives a change of screen and a reload, but not the closing of the tab, which a shared
 * computer would otherwise keep. The autosave sends it to the API; the store only remembers what
 * was saved.
 */
export const composeDraftStore = createStore<ComposeDraftState>()(
  persist(
    (set, get) => ({
      draft: null,
      startDraft: ({ ownerId, post }) => {
        set({
          draft: {
            ownerId,
            postId: post?.id ?? null,
            body: post?.body ?? '',
            thread: post?.thread ? [...post.thread] : [],
            accountIds: post ? [...post.accountIds] : [],
            mediaIds: post?.mediaIds ? [...post.mediaIds] : [],
            mode: DEFAULT_COMPOSE_MODE,
            scheduledDate: post?.scheduledDate ?? '',
            scheduledTime: post?.scheduledTime ?? DEFAULT_SCHEDULED_TIME,
            repeat: post?.repeat ?? false,
            revision: 0,
            savedRevision: 0,
          },
        });
      },
      changeBody: (body) => {
        const { draft } = get();
        if (draft) {
          set({ draft: withChange(draft, { body }) });
        }
      },
      changeThread: ({ body, thread }) => {
        const { draft } = get();
        if (draft) {
          set({ draft: withChange(draft, { body, thread: [...thread] }) });
        }
      },
      toggleAccount: (accountId) => {
        const { draft } = get();
        if (!draft) {
          return;
        }
        const isChosen = draft.accountIds.includes(accountId);
        const accountIds = isChosen
          ? draft.accountIds.filter((id) => id !== accountId)
          : [...draft.accountIds, accountId];
        set({ draft: withChange(draft, { accountIds }) });
      },
      changeMedia: (mediaIds) => {
        const { draft } = get();
        if (draft) {
          set({ draft: withChange(draft, { mediaIds: [...mediaIds] }) });
        }
      },
      changeMode: (mode) => {
        const { draft } = get();
        if (draft) {
          set({ draft: { ...draft, mode } });
        }
      },
      changeScheduledDate: (scheduledDate) => {
        const { draft } = get();
        if (draft) {
          set({ draft: withChange(draft, { scheduledDate }) });
        }
      },
      changeScheduledTime: (scheduledTime) => {
        const { draft } = get();
        if (draft) {
          set({ draft: withChange(draft, { scheduledTime }) });
        }
      },
      changeRepeat: (repeat) => {
        const { draft } = get();
        if (draft) {
          set({ draft: withChange(draft, { repeat }) });
        }
      },
      markSaved: ({ postId, revision }) => {
        const { draft } = get();
        const isOtherPost = !draft || (draft.postId !== null && draft.postId !== postId);
        if (isOtherPost) {
          return;
        }
        set({
          draft: { ...draft, postId, savedRevision: Math.max(draft.savedRevision, revision) },
        });
      },
      clearDraft: () => {
        set({ draft: null });
      },
    }),
    {
      name: COMPOSE_DRAFT_STORAGE_KEY,
      version: COMPOSE_DRAFT_STORAGE_VERSION,
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ draft }) => ({ draft }),
      // A draft stored by another version may lack fields: it is dropped, the API keeps the text.
      migrate: () => ({ draft: null }),
    },
  ),
);
