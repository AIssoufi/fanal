import { describe, expect, it } from 'vitest';

import { splitInlineCode } from './inlineCode';

describe('splitInlineCode', () => {
  it('splits the code between backticks from the words', () => {
    expect(splitInlineCode('Pendant le chargement : `aria-busy` et `aria-disabled`.')).toEqual([
      { text: 'Pendant le chargement : ', isCode: false },
      { text: 'aria-busy', isCode: true },
      { text: ' et ', isCode: false },
      { text: 'aria-disabled', isCode: true },
      { text: '.', isCode: false },
    ]);
  });

  it('keeps a text without code whole', () => {
    expect(splitInlineCode('Une seule action principale par écran.')).toEqual([
      { text: 'Une seule action principale par écran.', isCode: false },
    ]);
  });

  it('reads a text that starts or ends with code', () => {
    expect(splitInlineCode('`button` natif')).toEqual([
      { text: 'button', isCode: true },
      { text: ' natif', isCode: false },
    ]);
    expect(splitInlineCode('Élément `button`')).toEqual([
      { text: 'Élément ', isCode: false },
      { text: 'button', isCode: true },
    ]);
  });

  it('keeps a lone backtick in the text', () => {
    expect(splitInlineCode('Un `code` puis un ` seul')).toEqual([
      { text: 'Un ', isCode: false },
      { text: 'code', isCode: true },
      { text: ' puis un ` seul', isCode: false },
    ]);
    expect(splitInlineCode('`')).toEqual([{ text: '`', isCode: false }]);
  });

  it('gives no piece for an empty text or an empty code', () => {
    expect(splitInlineCode('')).toEqual([]);
    expect(splitInlineCode('``')).toEqual([]);
  });
});
