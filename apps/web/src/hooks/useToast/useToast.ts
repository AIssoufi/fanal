import { useContext } from 'react';

import { ToastContext } from '../../components/ToastProvider/context';
import type { ToastApi } from '../../components/ToastProvider/types';

/** Toasts outside `ToastProvider`: nothing shows, and nothing breaks. */
const NO_TOASTS: ToastApi = {
  showToast: () => '',
  dismissToast: () => undefined,
};

/**
 * Shows and dismisses the toasts of the app, the short notices of an action's outcome.
 * Outside `ToastProvider`, it does nothing.
 *
 * @returns `showToast`, which returns the id of the toast, and `dismissToast`.
 * @example
 * const { showToast } = useToast();
 * showToast({ message: 'Brouillon enregistré', actionLabel: 'Annuler', onAction: undo });
 */
export function useToast(): ToastApi {
  return useContext(ToastContext) ?? NO_TOASTS;
}
