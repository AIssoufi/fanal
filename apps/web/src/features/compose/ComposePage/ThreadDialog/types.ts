/** Message of the "Créer un fil" dialog, with an id that stays when it moves. */
export interface ThreadMessage {
  /** Id of the message in the dialog, such as `message-2`. */
  id: string;
  /** Text of the message. */
  text: string;
}

/** Control of a message that may take the focus: its text, or a move button. */
export type MessageControl = 'text' | 'up' | 'down';
