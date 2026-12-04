import { NETWORKS } from '@fanal/ui';

import type { Network } from '../../../api/types';
import { THREAD_TEXTS } from '../constants/texts';
import { MAIN_MESSAGE_INDEX } from '../constants/thread';
import type { ChangeThreadParams } from '../store/types';
import { countCharacters } from './characterCount';

/**
 * Turns any number into a count of messages: a whole number, 0 or more.
 *
 * @param value Number to read, possibly negative, fractional or `NaN`.
 * @returns The count, 0 for a value that is not one.
 */
function toCount(value: number): number {
  return Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}

/**
 * Names a message of a thread by its rank, as the Thread mockup labels its fields.
 *
 * @param index Rank of the message, 0 for the text of the post.
 * @returns "Message principal" for the first one, then "Réponse 1", "Réponse 2"…; a rank that is
 *   not a whole number above 0 names the first one.
 * @example getMessageLabel(2) // "Réponse 2"
 */
export function getMessageLabel(index: number): string {
  const isReply = Number.isInteger(index) && index > MAIN_MESSAGE_INDEX;
  return isReply ? `${THREAD_TEXTS.reply} ${String(index)}` : THREAD_TEXTS.main;
}

/** Parameters of {@link toThreadMessages}. */
export interface ToThreadMessagesParams {
  /** Text of the post. */
  body: string;
  /** Next messages of the thread, in their order. */
  thread: readonly string[];
}

/**
 * Lists every message of a thread, the text of the post first.
 *
 * @param params The text and the next messages.
 * @returns A new list: the text, then the next messages.
 */
export function toThreadMessages({ body, thread }: ToThreadMessagesParams): string[] {
  return [body, ...thread];
}

/**
 * Tells whether a message holds something else than blanks.
 *
 * @param message Text of a message.
 * @returns Whether a network would publish it.
 */
function isFilledMessage(message: string): boolean {
  return message.trim() !== '';
}

/**
 * Splits the messages of the "Créer un fil" dialog into the text of the post and its thread, as
 * the API stores them: the blank next messages are left out.
 *
 * @param messages Every message, the text of the post first.
 * @returns The text, empty without messages, and the next messages that hold something.
 * @example fromThreadMessages(['Texte', ' ', 'Suite']) // { body: 'Texte', thread: ['Suite'] }
 */
export function fromThreadMessages(messages: readonly string[]): ChangeThreadParams {
  const [body = '', ...replies] = messages;
  return { body, thread: replies.filter(isFilledMessage) };
}

/** Parameters of {@link moveItem}. */
export interface MoveItemParams<Item> {
  /** Items in their order. */
  items: readonly Item[];
  /** Rank of the item to move. */
  from: number;
  /** Rank that it takes. */
  to: number;
}

/**
 * Moves one item of a list to another rank, as the move buttons of a thread do.
 *
 * @param params The list and the two ranks.
 * @returns A new list; a copy in the same order when a rank is outside the list.
 * @example moveItem({ items: ['a', 'b', 'c'], from: 2, to: 0 }) // ['c', 'a', 'b']
 */
export function moveItem<Item>({ items, from, to }: MoveItemParams<Item>): Item[] {
  const moved = [...items];
  const isInList = (index: number) => Number.isInteger(index) && index >= 0 && index < items.length;
  if (!isInList(from) || !isInList(to)) {
    return moved;
  }
  const [item] = moved.splice(from, 1);
  moved.splice(to, 0, item as Item);
  return moved;
}

/** Parameters of {@link countTooLongMessages}. */
export interface CountTooLongMessagesParams {
  /** Messages of the thread. */
  messages: readonly string[];
  /** Network whose limit they must fit. */
  network: Network;
}

/**
 * Counts the messages longer than the limit of a network, counted as that network counts.
 *
 * @param params The messages and the network.
 * @returns How many pass the limit.
 */
export function countTooLongMessages({ messages, network }: CountTooLongMessagesParams): number {
  const limit = NETWORKS[network].characterLimit;
  return messages.filter((text) => countCharacters({ text, network }) > limit).length;
}

/** Parameters of {@link formatTooLongMessages}. */
export interface FormatTooLongMessagesParams {
  /** Messages too long for the network. */
  count: number;
  /** Network whose limit they pass. */
  network: Network;
}

/**
 * Writes how many messages of a thread pass the limit of a network, after the footer of the
 * Thread mockup.
 *
 * @param params The count and the network.
 * @returns "1 message trop long pour X", or "2 messages trop longs pour X".
 */
export function formatTooLongMessages({ count, network }: FormatTooLongMessagesParams): string {
  const total = toCount(count);
  const words = total === 1 ? THREAD_TEXTS.oneTooLong : THREAD_TEXTS.manyTooLong;
  return `${String(total)} ${words} ${NETWORKS[network].name}`;
}

/**
 * Writes how many messages a thread holds, in the footer of the "Créer un fil" dialog.
 *
 * @param count Messages of the thread, the text of the post included.
 * @returns "3 messages dans le fil", or "1 message dans le fil".
 */
export function formatMessageCount(count: number): string {
  const total = toCount(count);
  const words = total === 1 ? THREAD_TEXTS.oneMessage : THREAD_TEXTS.manyMessages;
  return `${String(total)} ${words}`;
}

/**
 * Writes the line under "Fil de publications", from the Main mockup.
 *
 * @param count Messages of the thread, the text of the post included.
 * @returns "3 messages enchaînés, publiés en fil sur X", or the tip of the Main mockup for a
 *   single post.
 */
export function formatThreadSummary(count: number): string {
  const total = toCount(count);
  if (total < 2) {
    return THREAD_TEXTS.emptySummary;
  }
  return `${String(total)} ${THREAD_TEXTS.summaryEnd}`;
}
