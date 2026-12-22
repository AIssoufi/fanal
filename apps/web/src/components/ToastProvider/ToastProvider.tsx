import { type ReactNode, useMemo, useReducer, useRef } from 'react';

import { TOAST_ID_PREFIX } from './constants';
import { ShownToastsContext, ToastContext } from './context';
import { ToastRegion } from './ToastRegion/ToastRegion';
import type { ToastApi } from './types';
import { toastsReducer } from './utils';

/** Props of {@link ToastProvider}. */
export interface ToastProviderProps {
  /** The app, whose components show toasts with `useToast`. */
  children?: ReactNode;
}

/**
 * Gives the app its toasts: the components inside show them with `useToast`, and the provider
 * renders them in the notifications area, after the app. A toast without a message is not shown.
 */
export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, dispatch] = useReducer(toastsReducer, []);
  const lastIdRef = useRef(0);

  const api = useMemo<ToastApi>(
    () => ({
      showToast: (request) => {
        const hasMessage = typeof request.message === 'string' && request.message.trim() !== '';
        if (!hasMessage) {
          return '';
        }
        lastIdRef.current += 1;
        const id = `${TOAST_ID_PREFIX}${String(lastIdRef.current)}`;
        dispatch({ type: 'show', toast: { ...request, id } });
        return id;
      },
      dismissToast: (id) => {
        dispatch({ type: 'dismiss', id });
      },
    }),
    [],
  );

  return (
    <ToastContext value={api}>
      <ShownToastsContext value={toasts}>{children}</ShownToastsContext>
      <ToastRegion toasts={toasts} onDismiss={api.dismissToast} />
    </ToastContext>
  );
}
