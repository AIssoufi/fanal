import { createStore } from 'zustand/vanilla';

/** State of {@link deletionResultStore}. */
export interface DeletionResultState {
  /** Whether an account was just deleted, which the sign-in page has yet to tell. */
  isAnnounced: boolean;
  /** Asks the sign-in page to tell that the account is deleted, before it opens. */
  announce: () => void;
  /** Forgets it, once the sign-in page showed the message. */
  dismiss: () => void;
}

/**
 * Tells the sign-in page that it opens after the deletion of an account. In memory only, never in
 * the address of the page: a link, the history or a reload would otherwise show the message again.
 */
export const deletionResultStore = createStore<DeletionResultState>()((set) => ({
  isAnnounced: false,
  announce: () => {
    set({ isAnnounced: true });
  },
  dismiss: () => {
    set({ isAnnounced: false });
  },
}));
