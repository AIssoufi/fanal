import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { type UseThreadMessagesParams, useThreadMessages } from './useThreadMessages';

/** Dialog of the tests, open on a thread of three messages. */
const OPEN_THREAD: UseThreadMessagesParams = {
  open: true,
  body: 'Texte',
  thread: ['Réponse 1', 'Réponse 2'],
  idPrefix: 'fil',
};

/**
 * Renders the hook.
 *
 * @param params Its first parameters.
 * @returns The hook, to read it and render it again.
 */
function renderMessages(params: UseThreadMessagesParams = OPEN_THREAD) {
  return renderHook((props: UseThreadMessagesParams) => useThreadMessages(props), {
    initialProps: params,
  });
}

/**
 * Reads the texts of the messages.
 *
 * @param result Result of the hook.
 * @returns The texts, in their order.
 */
function texts(result: { current: ReturnType<typeof useThreadMessages> }) {
  return result.current.messages.map(({ text }) => text);
}

describe('useThreadMessages', () => {
  it('starts from the text and the thread, each message with its own id', () => {
    const { result } = renderMessages();

    expect(texts(result)).toEqual(['Texte', 'Réponse 1', 'Réponse 2']);
    expect(new Set(result.current.messages.map(({ id }) => id)).size).toBe(3);
    expect(result.current.canAdd).toBe(true);
  });

  it('adds an empty first reply to a single post', () => {
    const { result } = renderMessages({ ...OPEN_THREAD, body: '', thread: [] });

    expect(texts(result)).toEqual(['', '']);
  });

  it('changes, adds and removes messages', () => {
    const { result } = renderMessages();
    const [, first] = result.current.messages;

    act(() => {
      result.current.changeMessage({ id: first?.id ?? '', text: 'Changée' });
    });
    act(() => {
      result.current.addMessage();
    });
    expect(texts(result)).toEqual(['Texte', 'Changée', 'Réponse 2', '']);

    act(() => {
      result.current.removeMessage(first?.id ?? '');
    });
    expect(texts(result)).toEqual(['Texte', 'Réponse 2', '']);
    const ids = result.current.messages.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('never removes the first message nor an unknown one', () => {
    const { result } = renderMessages();
    const [main] = result.current.messages;

    act(() => {
      result.current.removeMessage(main?.id ?? '');
      result.current.removeMessage('inconnu');
    });

    expect(texts(result)).toEqual(['Texte', 'Réponse 1', 'Réponse 2']);
  });

  it('moves a message up and down, the text of the post included, within the list', () => {
    const { result } = renderMessages();
    const [main, , last] = result.current.messages;

    act(() => {
      result.current.moveMessage({ id: last?.id ?? '', offset: -1 });
    });
    expect(texts(result)).toEqual(['Texte', 'Réponse 2', 'Réponse 1']);

    act(() => {
      result.current.moveMessage({ id: main?.id ?? '', offset: 1 });
    });
    expect(texts(result)).toEqual(['Réponse 2', 'Texte', 'Réponse 1']);

    act(() => {
      result.current.moveMessage({ id: main?.id ?? '', offset: 5 });
      result.current.moveMessage({ id: last?.id ?? '', offset: -3 });
      result.current.moveMessage({ id: 'inconnu', offset: 1 });
      result.current.moveMessage({ id: main?.id ?? '', offset: 0 });
    });
    expect(texts(result)).toEqual(['Réponse 2', 'Texte', 'Réponse 1']);
  });

  it('stops adding replies at 25 messages', () => {
    const thread = Array.from({ length: 23 }, (_, index) => `Réponse ${String(index + 1)}`);
    const { result } = renderMessages({ ...OPEN_THREAD, thread });

    act(() => {
      result.current.addMessage();
    });
    expect(result.current.messages).toHaveLength(25);
    expect(result.current.canAdd).toBe(false);

    act(() => {
      result.current.addMessage();
    });
    expect(result.current.messages).toHaveLength(25);
  });

  it('starts again from the draft at each opening, and keeps the messages while closed', () => {
    const { result, rerender } = renderMessages({ ...OPEN_THREAD, open: false });

    act(() => {
      result.current.addMessage();
    });
    rerender({ ...OPEN_THREAD, open: false, body: 'Nouveau' });
    expect(texts(result)).toEqual(['Texte', 'Réponse 1', 'Réponse 2', '']);

    rerender({ ...OPEN_THREAD, body: 'Nouveau', thread: ['Suite'] });
    expect(texts(result)).toEqual(['Nouveau', 'Suite']);

    act(() => {
      result.current.addMessage();
    });
    rerender({ ...OPEN_THREAD, body: 'Nouveau', thread: ['Suite'] });
    expect(texts(result)).toEqual(['Nouveau', 'Suite', '']);
  });
});
