import { type RefObject, useCallback, useLayoutEffect, useRef } from 'react';

import { insertToken } from '../../../../utils/insertion';

/** Parameters of {@link useTextInsertion}. */
export interface UseTextInsertionParams {
  /** Text area of the post, whose selection tells where to insert. */
  textAreaRef: RefObject<HTMLTextAreaElement | null>;
  /** Text of the post. */
  body: string;
  /** Called with the new text once a token is inserted. */
  onBodyChange?: (body: string) => void;
}

/**
 * Inserts tokens, such as an emoji or a link, at the cursor of the text area of the post. Once
 * the text has changed, the focus goes back to the text area, with the cursor right after the
 * token, so that the user types on.
 *
 * @param params The text area, the text and how to change it.
 * @returns The function that inserts a token.
 */
export function useTextInsertion({
  textAreaRef,
  body,
  onBodyChange,
}: UseTextInsertionParams): (token: string) => void {
  const pendingCursor = useRef<number | null>(null);

  useLayoutEffect(() => {
    const cursor = pendingCursor.current;
    const textArea = textAreaRef.current;
    if (cursor === null || !textArea) {
      return;
    }
    pendingCursor.current = null;
    textArea.focus();
    textArea.setSelectionRange(cursor, cursor);
  }, [body, textAreaRef]);

  return useCallback(
    (token: string) => {
      const textArea = textAreaRef.current;
      const inserted = insertToken({
        text: body,
        token,
        selectionStart: textArea?.selectionStart,
        selectionEnd: textArea?.selectionEnd,
      });
      if (inserted.text === body) {
        return;
      }
      pendingCursor.current = inserted.cursor;
      onBodyChange?.(inserted.text);
    },
    [body, onBodyChange, textAreaRef],
  );
}
