import { createStore } from 'zustand/vanilla';

/**
 * How the deletion of an account ended: `deleted` once the API confirmed it, `unconfirmed` when a
 * sending got no answer and the next one found no session, which does not tell whether the account
 * still exists.
 */
export type DeletionResult = 'deleted' | 'unconfirmed';

/** State of {@link deletionResultStore}. */
export interface DeletionResultState {
  /** Result that the sign-in page has yet to tell; `null` without any. */
  result: DeletionResult | null;
  /** Asks the sign-in page to tell this result, before it opens. */
  announce: (result: DeletionResult) => void;
  /** Forgets it, once the sign-in page showed the message. */
  dismiss: () => void;
}

/**
 * Tells the sign-in page that it opens after the deletion of an account, and how it ended. In
 * memory only, never in the address of the page: a link, the history or a reload would otherwise
 * show the message again.
 */
export const deletionResultStore = createStore<DeletionResultState>()((set) => ({
  result: null,
  announce: (result) => {
    set({ result });
  },
  dismiss: () => {
    set({ result: null });
  },
}));
