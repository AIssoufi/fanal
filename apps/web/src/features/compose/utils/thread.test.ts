import { describe, expect, it } from 'vitest';

import {
  countTooLongMessages,
  formatMessageCount,
  formatThreadSummary,
  formatTooLongMessages,
  fromThreadMessages,
  getMessageLabel,
  moveItem,
  toThreadMessages,
} from './thread';

describe('getMessageLabel', () => {
  it('names the text of the post, then each reply by its rank', () => {
    expect(getMessageLabel(0)).toBe('Message principal');
    expect(getMessageLabel(1)).toBe('Réponse 1');
    expect(getMessageLabel(24)).toBe('Réponse 24');
  });

  it('names the text of the post for a rank that is not one', () => {
    expect(getMessageLabel(-1)).toBe('Message principal');
    expect(getMessageLabel(1.5)).toBe('Message principal');
    expect(getMessageLabel(Number.NaN)).toBe('Message principal');
  });
});

describe('toThreadMessages', () => {
  it('puts the text of the post first, in a new list', () => {
    const thread = ['Réponse 1', 'Réponse 2'];

    expect(toThreadMessages({ body: 'Texte', thread })).toEqual([
      'Texte',
      'Réponse 1',
      'Réponse 2',
    ]);
    expect(toThreadMessages({ body: '', thread: [] })).toEqual(['']);
  });
});

describe('fromThreadMessages', () => {
  it('splits the text from the next messages, without the blank ones', () => {
    expect(fromThreadMessages(['Texte', ' ', 'Suite', '', '\n'])).toEqual({
      body: 'Texte',
      thread: ['Suite'],
    });
  });

  it('keeps a blank text, and gives an empty one without messages', () => {
    expect(fromThreadMessages(['  ', 'Suite'])).toEqual({ body: '  ', thread: ['Suite'] });
    expect(fromThreadMessages([])).toEqual({ body: '', thread: [] });
  });
});

describe('moveItem', () => {
  const items = ['a', 'b', 'c'];

  it('moves an item up, down, or to the first rank', () => {
    expect(moveItem({ items, from: 1, to: 0 })).toEqual(['b', 'a', 'c']);
    expect(moveItem({ items, from: 1, to: 2 })).toEqual(['a', 'c', 'b']);
    expect(moveItem({ items, from: 2, to: 0 })).toEqual(['c', 'a', 'b']);
  });

  it('gives a copy in the same order for a rank outside the list', () => {
    for (const [from, to] of [
      [0, -1],
      [2, 3],
      [-1, 0],
      [Number.NaN, 0],
      [0.5, 1],
    ]) {
      const moved = moveItem({ items, from: from ?? 0, to: to ?? 0 });

      expect(moved).toEqual(items);
      expect(moved).not.toBe(items);
    }
    expect(moveItem({ items: [], from: 0, to: 0 })).toEqual([]);
  });
});

describe('countTooLongMessages', () => {
  it('counts the messages past the limit of the network, not those right at it', () => {
    const messages = ['a'.repeat(280), 'a'.repeat(281), 'Court', 'b'.repeat(300)];

    expect(countTooLongMessages({ messages, network: 'x' })).toBe(2);
    expect(countTooLongMessages({ messages, network: 'facebook' })).toBe(0);
    expect(countTooLongMessages({ messages: [], network: 'x' })).toBe(0);
  });

  it('counts a link as X does', () => {
    const link = `https://maisonlumen.fr/${'a'.repeat(300)}`;

    expect(countTooLongMessages({ messages: [link], network: 'x' })).toBe(0);
    expect(countTooLongMessages({ messages: [link], network: 'tiktok' })).toBe(0);
    expect(countTooLongMessages({ messages: [link], network: 'linkedin' })).toBe(0);
  });
});

describe('formatTooLongMessages', () => {
  it('writes the count and the network, singular or plural', () => {
    expect(formatTooLongMessages({ count: 1, network: 'x' })).toBe('1 message trop long pour X');
    expect(formatTooLongMessages({ count: 2, network: 'linkedin' })).toBe(
      '2 messages trop longs pour LinkedIn',
    );
  });

  it('writes 0 for a count that is not one', () => {
    expect(formatTooLongMessages({ count: Number.NaN, network: 'x' })).toBe(
      '0 messages trop longs pour X',
    );
    expect(formatTooLongMessages({ count: -3, network: 'x' })).toBe('0 messages trop longs pour X');
  });
});

describe('formatMessageCount', () => {
  it('writes the messages of the thread, singular or plural', () => {
    expect(formatMessageCount(3)).toBe('3 messages dans le fil');
    expect(formatMessageCount(1)).toBe('1 message dans le fil');
    expect(formatMessageCount(1.7)).toBe('1 message dans le fil');
    expect(formatMessageCount(Number.POSITIVE_INFINITY)).toBe('0 messages dans le fil');
  });
});

describe('formatThreadSummary', () => {
  it('writes the messages of a thread, from two', () => {
    expect(formatThreadSummary(3)).toBe('3 messages enchaînés, publiés en fil sur X');
    expect(formatThreadSummary(2)).toBe('2 messages enchaînés, publiés en fil sur X');
  });

  it('gives the tip of the Main mockup for a single post', () => {
    for (const count of [1, 0, -2, Number.NaN]) {
      expect(formatThreadSummary(count)).toBe('Sur X, un texte long passe mieux découpé en fil.');
    }
  });
});
