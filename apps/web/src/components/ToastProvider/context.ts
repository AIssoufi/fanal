import { createContext } from 'react';

import type { ToastApi } from './types';

/** Toasts of the app, given by `ToastProvider` and read with `useToast`; null outside it. */
export const ToastContext = createContext<ToastApi | null>(null);
