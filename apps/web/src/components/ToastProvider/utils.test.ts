import { describe, expect, it } from 'vitest';

import type { ToastAction, ToastEntry } from './types';
import { isSelfDismissing, toastsReducer } from './utils';

/** A confirmation on screen. */
const SAVED: ToastEntry = {
  id: 'toast-1',
  message: 'Brouillon enregistré',
  actionLabel: 'Annuler',
};

/** An error on screen. */
const FAILED: ToastEntry = {
  id: 'toast-2',
  tone: 'error',
  message: 'Impossible d’enregistrer le brouillon.',
  actionLabel: 'Réessayer',
  onAction: () => undefined,
};

describe('toastsReducer', () => {
  it('adds a toast after the others', () => {
    expect(toastsReducer([SAVED], { type: 'show', toast: FAILED })).toEqual([SAVED, FAILED]);
  });

  it('adds a toast to an empty list', () => {
    expect(toastsReducer([], { type: 'show', toast: SAVED })).toEqual([SAVED]);
  });

  it('puts a toast in place of the one of its group, after the others', () => {
    const moved: ToastEntry = { ...SAVED, id: 'toast-3', group: 'move' };
    const movedAgain: ToastEntry = { ...SAVED, id: 'toast-4', group: 'move' };

    expect(toastsReducer([moved, FAILED], { type: 'show', toast: movedAgain })).toEqual([
      FAILED,
      movedAgain,
    ]);
  });

  it('keeps the toasts without a group and those of another one', () => {
    const other: ToastEntry = { ...SAVED, id: 'toast-3', group: 'other' };
    const moved: ToastEntry = { ...SAVED, id: 'toast-4', group: 'move' };

    expect(toastsReducer([SAVED, other], { type: 'show', toast: moved })).toEqual([
      SAVED,
      other,
      moved,
    ]);
  });

  it('takes away the toast of an id', () => {
    expect(toastsReducer([SAVED, FAILED], { type: 'dismiss', id: 'toast-1' })).toEqual([FAILED]);
  });

  it.each(['toast-9', ''])('keeps the same list for the unknown id %j', (id) => {
    const toasts = [SAVED, FAILED];

    expect(toastsReducer(toasts, { type: 'dismiss', id })).toBe(toasts);
  });

  it('keeps the same list for an unknown change', () => {
    const toasts = [SAVED];

    expect(toastsReducer(toasts, { type: 'clear' } as unknown as ToastAction)).toBe(toasts);
  });
});

describe('isSelfDismissing', () => {
  it('lets a confirmation go away by itself, with or without an action', () => {
    expect(isSelfDismissing(SAVED)).toBe(true);
    expect(isSelfDismissing({ tone: 'default', actionLabel: undefined })).toBe(true);
  });

  it('keeps an error with an action until the user acts', () => {
    expect(isSelfDismissing(FAILED)).toBe(false);
  });

  it.each([undefined, '', '   '])(
    'lets an error with the action label %j go away by itself',
    (actionLabel) => {
      expect(isSelfDismissing({ tone: 'error', actionLabel })).toBe(true);
    },
  );
});
