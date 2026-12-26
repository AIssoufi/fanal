import { describe, expect, it } from 'vitest';

import { type DeletionResult, deletionResultStore } from './deletionResultStore';

describe('deletionResultStore', () => {
  it.each<DeletionResult>(['deleted', 'unconfirmed'])(
    'holds the result « %s » until it is dismissed, however many times it is announced',
    (result) => {
      expect(deletionResultStore.getState().result).toBeNull();

      deletionResultStore.getState().announce(result);
      deletionResultStore.getState().announce(result);
      expect(deletionResultStore.getState().result).toBe(result);

      deletionResultStore.getState().dismiss();
      expect(deletionResultStore.getState().result).toBeNull();
    },
  );

  it('keeps the last result announced', () => {
    deletionResultStore.getState().announce('unconfirmed');
    deletionResultStore.getState().announce('deleted');

    expect(deletionResultStore.getState().result).toBe('deleted');
  });

  it('dismisses nothing without an announcement', () => {
    deletionResultStore.getState().dismiss();

    expect(deletionResultStore.getState().result).toBeNull();
  });
});
