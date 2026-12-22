import { useContext } from 'react';

import { ShownToastsContext } from '../../components/ToastProvider/context';

/**
 * Tells whether a toast is still on screen, such as to mark what it offers to undo for as long as
 * it does.
 *
 * @param id Id of the toast, as `showToast` gave it.
 * @returns `false` once it went away, without an id or outside `ToastProvider`.
 */
export function useIsToastShown(id: string | undefined): boolean {
  const toasts = useContext(ShownToastsContext);
  return toasts.some((toast) => toast.id === id);
}
