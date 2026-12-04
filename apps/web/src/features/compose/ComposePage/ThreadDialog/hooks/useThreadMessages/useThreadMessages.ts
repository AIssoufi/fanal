import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { THREAD_MAX_MESSAGES } from '../../../../constants/thread';
import { moveItem, toThreadMessages } from '../../../../utils/thread';
import { MESSAGE_ID_PREFIX } from '../../constants';
import type { MessageControl, ThreadMessage } from '../../types';
import { getControlId } from '../../utils';

/** Parameters of {@link useThreadMessages}. */
export interface UseThreadMessagesParams {
  /** Whether the dialog is open: each opening starts again from the text and the thread. */
  open: boolean;
  /** Text of the post, the first message. */
  body: string;
  /** Next messages of the thread, in their order. */
  thread: readonly string[];
  /** Start of the ids of the dialog, which the controls of each message share. */
  idPrefix: string;
}

/** Parameters of `changeMessage` of {@link ThreadMessagesState}. */
export interface ChangeMessageParams {
  /** Id of the message. */
  id: string;
  /** Its new text. */
  text: string;
}

/** Parameters of `moveMessage` of {@link ThreadMessagesState}. */
export interface MoveMessageParams {
  /** Id of the message. */
  id: string;
  /** Ranks to move it by: -1 up, 1 down. */
  offset: number;
}

/** What {@link useThreadMessages} gives. */
export interface ThreadMessagesState {
  /** Messages of the dialog, the text of the post first. */
  messages: ThreadMessage[];
  /** Whether a reply may still be added, below the most messages of a thread. */
  canAdd: boolean;
  /** Changes the text of a message. */
  changeMessage: (params: ChangeMessageParams) => void;
  /** Adds an empty reply at the end, then focuses it. */
  addMessage: () => void;
  /** Removes a reply, then focuses the message before it; the first message stays. */
  removeMessage: (id: string) => void;
  /** Moves a message up or down, and keeps the focus on its move button. */
  moveMessage: (params: MoveMessageParams) => void;
}

/** Messages of the dialog, and the number of the next id. */
interface MessagesState {
  /** Messages, the text of the post first. */
  messages: ThreadMessage[];
  /** Number of the id of the next message added. */
  nextNumber: number;
}

/** Control to focus once the messages are drawn again. */
interface FocusRequest {
  /** Id of the message. */
  messageId: string;
  /** Its control. */
  control: MessageControl;
}

/** Parameters of {@link startMessages}. */
interface StartMessagesParams {
  /** Text of the post. */
  body: string;
  /** Next messages of the thread. */
  thread: readonly string[];
}

/**
 * Gives the messages that the dialog opens with: the text, then the thread, or an empty first
 * reply for a single post, since the dialog is there to create one.
 *
 * @param params The text and the thread.
 * @returns The messages, each with its id.
 */
function startMessages({ body, thread }: StartMessagesParams): MessagesState {
  const texts = toThreadMessages({ body, thread });
  if (thread.length === 0) {
    texts.push('');
  }
  return {
    messages: texts.map((text, index) => ({ id: `${MESSAGE_ID_PREFIX}${String(index)}`, text })),
    nextNumber: texts.length,
  };
}

/** Parameters of {@link focusControl}. */
interface FocusControlParams extends FocusRequest {
  /** Start of the ids of the dialog. */
  idPrefix: string;
}

/**
 * Focuses a control of a message. A move button that became disabled, at the top or the bottom
 * of the list, hands the focus to the other one.
 *
 * @param params The message, its control and the start of the ids.
 */
function focusControl({ idPrefix, messageId, control }: FocusControlParams): void {
  const element = document.getElementById(getControlId({ idPrefix, messageId, control }));
  const isDisabledButton = element instanceof HTMLButtonElement && element.disabled;
  if (!isDisabledButton) {
    element?.focus();
    return;
  }
  const otherControl = control === 'up' ? 'down' : 'up';
  document.getElementById(getControlId({ idPrefix, messageId, control: otherControl }))?.focus();
}

/**
 * Keeps the messages of the "Créer un fil" dialog while it is open: their texts, the replies
 * added, removed and moved. Each opening starts again from the text and the thread of the draft;
 * the focus follows the message that the user acts on, so the keyboard never loses its place.
 *
 * @param params Whether the dialog is open, the draft and the start of the ids.
 * @returns The messages and the actions on them.
 */
export function useThreadMessages({
  open,
  body,
  thread,
  idPrefix,
}: UseThreadMessagesParams): ThreadMessagesState {
  const [state, setState] = useState(() => startMessages({ body, thread }));
  const [wasOpen, setWasOpen] = useState(open);
  const focusRequest = useRef<FocusRequest | null>(null);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setState(startMessages({ body, thread }));
    }
  }

  useLayoutEffect(() => {
    const request = focusRequest.current;
    if (request) {
      focusRequest.current = null;
      focusControl({ ...request, idPrefix });
    }
  }, [state, idPrefix]);

  const changeMessage = useCallback(({ id, text }: ChangeMessageParams) => {
    setState((current) => ({
      ...current,
      messages: current.messages.map((message) => (message.id === id ? { id, text } : message)),
    }));
  }, []);

  const addMessage = useCallback(() => {
    setState((current) => {
      if (current.messages.length >= THREAD_MAX_MESSAGES) {
        return current;
      }
      const id = `${MESSAGE_ID_PREFIX}${String(current.nextNumber)}`;
      focusRequest.current = { messageId: id, control: 'text' };
      return {
        messages: [...current.messages, { id, text: '' }],
        nextNumber: current.nextNumber + 1,
      };
    });
  }, []);

  const removeMessage = useCallback((id: string) => {
    setState((current) => {
      const index = current.messages.findIndex((message) => message.id === id);
      const previous = current.messages[index - 1];
      if (!previous) {
        return current;
      }
      focusRequest.current = { messageId: previous.id, control: 'text' };
      return { ...current, messages: current.messages.filter((message) => message.id !== id) };
    });
  }, []);

  const moveMessage = useCallback(({ id, offset }: MoveMessageParams) => {
    setState((current) => {
      const from = current.messages.findIndex((message) => message.id === id);
      const to = from + offset;
      const isInList = from >= 0 && to >= 0 && to < current.messages.length && to !== from;
      if (!isInList) {
        return current;
      }
      focusRequest.current = { messageId: id, control: offset < 0 ? 'up' : 'down' };
      return { ...current, messages: moveItem({ items: current.messages, from, to }) };
    });
  }, []);

  return {
    messages: state.messages,
    canAdd: state.messages.length < THREAD_MAX_MESSAGES,
    changeMessage,
    addMessage,
    removeMessage,
    moveMessage,
  };
}
