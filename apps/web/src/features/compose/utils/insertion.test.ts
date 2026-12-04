import { describe, expect, it } from 'vitest';

import { insertToken } from './insertion';

describe('insertToken', () => {
  it('inserts a token at the cursor, separated from the words that touch it', () => {
    expect(insertToken({ text: 'Venezvoir', token: '✨', selectionStart: 5 })).toEqual({
      text: 'Venez ✨ voir',
      cursor: 8,
    });
  });

  it('adds no space next to a blank, nor at the edges of the text', () => {
    expect(insertToken({ text: 'Venez  voir', token: '✨', selectionStart: 6 })).toEqual({
      text: 'Venez ✨ voir',
      cursor: 7,
    });
    expect(insertToken({ text: '', token: '✨' })).toEqual({ text: '✨', cursor: 1 });
    expect(insertToken({ text: 'Fin\n', token: '✨' })).toEqual({ text: 'Fin\n✨', cursor: 5 });
  });

  it('replaces the selected text', () => {
    expect(
      insertToken({
        text: 'Voir le site maintenant',
        token: 'https://maisonlumen.fr',
        selectionStart: 5,
        selectionEnd: 12,
      }),
    ).toEqual({ text: 'Voir https://maisonlumen.fr maintenant', cursor: 27 });
  });

  it('inserts at the end without a selection, or with one out of the text', () => {
    expect(insertToken({ text: 'Voir', token: 'https://maisonlumen.fr' })).toEqual({
      text: 'Voir https://maisonlumen.fr',
      cursor: 27,
    });
    expect(insertToken({ text: 'Voir', token: '✨', selectionStart: 99 })).toEqual({
      text: 'Voir ✨',
      cursor: 6,
    });
    expect(insertToken({ text: 'Voir', token: '✨', selectionStart: Number.NaN })).toEqual({
      text: 'Voir ✨',
      cursor: 6,
    });
  });

  it('takes a negative position as the start, and an end before the start as the start', () => {
    expect(insertToken({ text: 'Voir', token: '✨', selectionStart: -3 })).toEqual({
      text: '✨ Voir',
      cursor: 2,
    });
    expect(insertToken({ text: 'Voir', token: '✨', selectionStart: 2, selectionEnd: 1 })).toEqual({
      text: 'Vo ✨ ir',
      cursor: 5,
    });
  });

  it('trims the token, and changes nothing for a blank one', () => {
    expect(insertToken({ text: 'Voir', token: '  https://a.fr  ' })).toEqual({
      text: 'Voir https://a.fr',
      cursor: 17,
    });
    expect(insertToken({ text: 'Voir', token: '   ', selectionStart: 2 })).toEqual({
      text: 'Voir',
      cursor: 2,
    });
  });
});
