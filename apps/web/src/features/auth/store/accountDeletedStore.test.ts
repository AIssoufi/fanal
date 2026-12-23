import { describe, expect, it } from 'vitest';

import { accountDeletedStore } from './accountDeletedStore';

describe('accountDeletedStore', () => {
  it('holds the announcement until it is dismissed, however many times it is made', () => {
    expect(accountDeletedStore.getState().isAnnounced).toBe(false);

    accountDeletedStore.getState().announce();
    accountDeletedStore.getState().announce();
    expect(accountDeletedStore.getState().isAnnounced).toBe(true);

    accountDeletedStore.getState().dismiss();
    expect(accountDeletedStore.getState().isAnnounced).toBe(false);
  });

  it('dismisses nothing without an announcement', () => {
    accountDeletedStore.getState().dismiss();

    expect(accountDeletedStore.getState().isAnnounced).toBe(false);
  });
});
