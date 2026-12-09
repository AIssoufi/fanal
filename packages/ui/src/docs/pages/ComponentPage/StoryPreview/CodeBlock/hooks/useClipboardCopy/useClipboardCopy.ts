import { useCallback, useEffect, useRef, useState } from 'react';

import { COPY_FEEDBACK_DURATION_MS } from '../../constants';
import type { CopyStatus } from '../../types';
import { writeToClipboard } from '../../utils/clipboard';

/** Parameters of {@link useClipboardCopy}. */
export interface UseClipboardCopyParams {
  /** How long the outcome of a copy stays told, in milliseconds; two seconds by default. */
  feedbackMs?: number;
}

/** What {@link useClipboardCopy} gives. */
export interface ClipboardCopy {
  /**
   * Outcome of the last copy, `copied` or `failed`, for `feedbackMs` after it; `idle` before any
   * copy and once that time is over.
   */
  status: CopyStatus;
  /** Copies a text; resolves to whether it reached the clipboard. */
  copy: (text: string) => Promise<boolean>;
}

/**
 * Copies texts to the clipboard and tells the outcome of each copy for a while: `copied` when the
 * text reached the clipboard, `failed` when the browser refused it or has no clipboard. A new copy
 * replaces the outcome and restarts its time.
 *
 * @returns The outcome of the last copy while it is told, and the function that copies.
 */
export function useClipboardCopy({
  feedbackMs = COPY_FEEDBACK_DURATION_MS,
}: UseClipboardCopyParams = {}): ClipboardCopy {
  const [status, setStatus] = useState<CopyStatus>('idle');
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
      if (!isMountedRef.current) {
        return isWritten;
      }
      clearTimeout(timerRef.current);
      setStatus(isWritten ? 'copied' : 'failed');
      timerRef.current = setTimeout(() => {
        setStatus('idle');
      }, feedbackMs);
      return isWritten;
    },
    [feedbackMs],
  );

  return { status, copy };
}
