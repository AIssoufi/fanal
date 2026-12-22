import { createContext } from 'react';

import type { ToastApi, ToastEntry } from './types';

/** Toasts of the app, given by `ToastProvider` and read with `useToast`; null outside it. */
export const ToastContext = createContext<ToastApi | null>(null);

/** Toasts on screen, given by `ToastProvider` and read with `useIsToastShown`; none outside it. */
export const ShownToastsContext = createContext<readonly ToastEntry[]>([]);
