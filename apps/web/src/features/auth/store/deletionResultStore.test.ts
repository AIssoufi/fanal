import { describe, expect, it } from 'vitest';

import { deletionResultStore } from './deletionResultStore';

describe('deletionResultStore', () => {
  it('holds the announcement until it is dismissed, however many times it is made', () => {
    expect(deletionResultStore.getState().isAnnounced).toBe(false);

    deletionResultStore.getState().announce();
    deletionResultStore.getState().announce();
    expect(deletionResultStore.getState().isAnnounced).toBe(true);

    deletionResultStore.getState().dismiss();
    expect(deletionResultStore.getState().isAnnounced).toBe(false);
  });

  it('dismisses nothing without an announcement', () => {
    deletionResultStore.getState().dismiss();

    expect(deletionResultStore.getState().isAnnounced).toBe(false);
  });
});
