import { useCallback } from 'react';

import { getDemoLockMessage } from '../../api/problems';
import { DEMO_TEXTS } from '../../constants/demo';
import { useToast } from '../useToast/useToast';

/**
 * Shows the toast of a refusal of the demo.
 *
 * @param error What a call to the API threw, of any kind.
 * @returns Whether the demo refused the action, and the toast shows it: nothing else is to tell.
 */
export type ShowDemoLock = (error: unknown) => boolean;

/**
 * Tells what the shared account of the demo may not do, on a page that still offers it, such as one
 * opened before the refusal: an error toast shows the sentence of the API, with « Fermer » and no
 * « Réessayer », since the same call would be refused again. An open dialog has to close, or the
 * toast behind it could not be pressed.
 *
 * @returns How to show the refusal of an error, if it is one.
 * @example
 * const showDemoLock = useDemoLockToast();
 * if (showDemoLock(error)) {
 *   onClose();
 *   return;
 * }
 */
export function useDemoLockToast(): ShowDemoLock {
  const { showToast } = useToast();

  return useCallback(
    (error) => {
      const message = getDemoLockMessage(error);
      if (message === undefined) {
        return false;
      }
      showToast({
        tone: 'error',
        message,
        actionLabel: DEMO_TEXTS.closeRefusal,
        // The toast goes away with its action: there is nothing else to do.
        onAction: () => undefined,
      });
      return true;
    },
    [showToast],
  );
}
