import { useCallback, useEffect, useRef, useState } from 'react';

import { COPIED_DURATION_MS } from '../../constants';
import { writeToClipboard } from '../../utils/clipboard';

/** Parameters of {@link useClipboardCopy}. */
export interface UseClipboardCopyParams {
  /** How long the copy stays confirmed, in milliseconds; two seconds by default. */
  confirmationMs?: number;
}

/** What {@link useClipboardCopy} gives. */
export interface ClipboardCopy {
  /** Whether a copy succeeded less than `confirmationMs` ago. */
  isCopied: boolean;
  /** Copies a text; resolves to whether it reached the clipboard. */
  copy: (text: string) => Promise<boolean>;
}

/**
 * Copies texts to the clipboard and confirms each copy for a while. A new copy restarts the
 * confirmation; a refused copy confirms nothing.
 *
 * @returns Whether the last copy is still confirmed, and the function that copies.
 */
export function useClipboardCopy({
  confirmationMs = COPIED_DURATION_MS,
}: UseClipboardCopyParams = {}): ClipboardCopy {
  const [isCopied, setIsCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearTimeout(timerRef.current);
    };
  }, []);

  const copy = useCallback(
    async (text: string) => {
      const isWritten = await writeToClipboard(text);
      // The block may be gone by the time the browser answers: no timer then.
      if (!isWritten || !isMountedRef.current) {
        return isWritten;
      }
      clearTimeout(timerRef.current);
      setIsCopied(true);
      timerRef.current = setTimeout(() => {
        setIsCopied(false);
      }, confirmationMs);
      return true;
    },
    [confirmationMs],
  );

  return { isCopied, copy };
}
