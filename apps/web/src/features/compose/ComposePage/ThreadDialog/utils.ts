import type { MessageControl } from './types';

/** Parameters of {@link getControlId}. */
export interface GetControlIdParams {
  /** Start of the ids of the dialog, from `useId`. */
  idPrefix: string;
  /** Id of the message. */
  messageId: string;
  /** Control of the message. */
  control: MessageControl;
}

/**
 * Gives the id of a control of a message of the dialog, so that the focus can go back to it once
 * the message moves.
 *
 * @param params The start of the ids, the message and its control.
 * @returns An id such as `«r3»-message-2-up`.
 */
export function getControlId({ idPrefix, messageId, control }: GetControlIdParams): string {
  return `${idPrefix}-${messageId}-${control}`;
}
