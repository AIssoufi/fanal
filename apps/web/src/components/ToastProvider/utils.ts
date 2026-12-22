import type { ToastAction, ToastEntry } from './types';

/**
 * Applies a change to the list of toasts on screen, oldest first.
 *
 * @param toasts Toasts on screen.
 * @param action Toast to show, or id of the toast to take away.
 * @returns The new list; the same one when nothing changes.
 */
export function toastsReducer(toasts: ToastEntry[], action: ToastAction): ToastEntry[] {
  switch (action.type) {
    case 'show': {
      const { group } = action.toast;
      const others = group === undefined ? toasts : toasts.filter((toast) => toast.group !== group);
      return [...others, action.toast];
    }
    case 'dismiss': {
      const remaining = toasts.filter((toast) => toast.id !== action.id);
      return remaining.length === toasts.length ? toasts : remaining;
    }
    default:
      return toasts;
  }
}

/**
 * Tells whether a toast goes away by itself: confirmations and informations do, and so does an
 * error that came without an action, which the user could not dismiss otherwise.
 *
 * @param toast Toast on screen.
 * @returns Whether to take it away after a few seconds.
 */
export function isSelfDismissing(toast: Pick<ToastEntry, 'tone' | 'actionLabel'>): boolean {
  const isError = toast.tone === 'error';
  const hasAction = typeof toast.actionLabel === 'string' && toast.actionLabel.trim() !== '';
  return !isError || !hasAction;
}
