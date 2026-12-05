import { useNavigate } from '@tanstack/react-router';
import { useCallback, useEffect, useRef, useState } from 'react';

/** What {@link useCloseSettings} gives to the route of the settings of an account. */
export interface CloseSettings {
  /** Whether the dialog is closing: the route gives it `open={false}` at once. */
  isClosing: boolean;
  /** Closes the dialog, then goes back to `/comptes`. */
  close: () => void;
}

/**
 * Closes the settings of an account before leaving their address for `/comptes`. The dialog
 * closes first, so that the browser gives the focus back to « Paramètres » on the page below:
 * a dialog that the navigation removes while open gives it back to nobody. The effects of the
 * dialog run before those of the route that calls the hook, so the navigation comes after the
 * close, once.
 *
 * @returns Whether the dialog is closing, and how to close it.
 */
export function useCloseSettings(): CloseSettings {
  const navigate = useNavigate();
  const [isClosing, setIsClosing] = useState(false);
  const hasLeftRef = useRef(false);

  useEffect(() => {
    if (!isClosing || hasLeftRef.current) {
      return;
    }
    hasLeftRef.current = true;
    void navigate({ to: '/comptes', search: {} });
  }, [isClosing, navigate]);

  const close = useCallback(() => {
    setIsClosing(true);
  }, []);

  return { isClosing, close };
}
