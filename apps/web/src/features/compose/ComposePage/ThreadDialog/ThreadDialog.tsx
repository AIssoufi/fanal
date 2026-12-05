import { Button, Dialog } from '@fanal/ui';
import { useId } from 'react';

import { THREAD_TEXTS } from '../../constants/texts';
import { THREAD_NETWORK } from '../../constants/thread';
import type { ChangeThreadParams } from '../../store/types';
import type { NetworkSignatures } from '../../types';
import {
  countTooLongMessages,
  formatMessageCount,
  formatTooLongMessages,
  fromThreadMessages,
} from '../../utils/thread';
import { useThreadMessages } from './hooks/useThreadMessages/useThreadMessages';
import * as styles from './ThreadDialog.css';
import { ThreadMessageField } from './ThreadMessageField/ThreadMessageField';
import { getControlId } from './utils';

/** Props of {@link ThreadDialog}. */
export interface ThreadDialogProps {
  /**
   * Whether the dialog is open. Each opening starts again from `body` and `thread`.
   *
   * @default false
   */
  open?: boolean;
  /** Text of the post, the first message. */
  body?: string;
  /** Next messages of the thread, in their order. */
  thread?: readonly string[];
  /** Signatures of the chosen accounts, by network: the first message counts those of X. */
  signatures?: NetworkSignatures;
  /**
   * Called by "Insérer le fil" with the text and the next messages, the blank ones left out. The
   * caller saves them and closes the dialog.
   */
  onInsert?: (params: ChangeThreadParams) => void;
  /** Called by "Annuler", "Fermer" and Escape: the changes of the dialog are lost. */
  onClose?: () => void;
}

/** Thread of a dialog opened without one. */
const NO_THREAD: readonly string[] = [];

/**
 * "Créer un fil" dialog of the editor, from the Thread mockup: the text of the post, then each
 * reply, with its count on X. Replies are added up to 25 messages, removed, and moved with
 * "Monter" and "Descendre". The footer tells how many messages the thread holds, or how many are
 * too long for X; "Insérer le fil" gives them to the editor.
 */
export function ThreadDialog({
  open = false,
  body = '',
  thread = NO_THREAD,
  signatures,
  onInsert,
  onClose,
}: ThreadDialogProps) {
  const idPrefix = useId();
  const { messages, canAdd, changeMessage, addMessage, removeMessage, moveMessage } =
    useThreadMessages({ open, body, thread, idPrefix });
  const texts = messages.map(({ text }) => text);
  const tooLong = countTooLongMessages({ messages: texts, network: THREAD_NETWORK });
  const summary =
    tooLong > 0
      ? formatTooLongMessages({ count: tooLong, network: THREAD_NETWORK })
      : formatMessageCount(messages.length);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={THREAD_TEXTS.dialogTitle}
      description={THREAD_TEXTS.dialogDescription}
      size="lg"
      actions={
        open && (
          <>
            <span role="status" className={styles.summary}>
              {summary}
            </span>
            <Button onClick={onClose}>{THREAD_TEXTS.cancel}</Button>
            <Button variant="primary" onClick={() => onInsert?.(fromThreadMessages(texts))}>
              {THREAD_TEXTS.insert}
            </Button>
          </>
        )
      }
    >
      {open && (
        <>
          <ol className={styles.messages}>
            {messages.map((message, index) => (
              <ThreadMessageField
                key={message.id}
                index={index}
                total={messages.length}
                text={message.text}
                signatures={signatures}
                textId={getControlId({ idPrefix, messageId: message.id, control: 'text' })}
                moveUpId={getControlId({ idPrefix, messageId: message.id, control: 'up' })}
                moveDownId={getControlId({ idPrefix, messageId: message.id, control: 'down' })}
                onTextChange={(text) => {
                  changeMessage({ id: message.id, text });
                }}
                onRemove={() => {
                  removeMessage(message.id);
                }}
                onMoveUp={() => {
                  moveMessage({ id: message.id, offset: -1 });
                }}
                onMoveDown={() => {
                  moveMessage({ id: message.id, offset: 1 });
                }}
              />
            ))}
          </ol>
          <Button icon="plus" disabled={!canAdd} className={styles.add} onClick={addMessage}>
            {THREAD_TEXTS.add}
          </Button>
        </>
      )}
    </Dialog>
  );
}
