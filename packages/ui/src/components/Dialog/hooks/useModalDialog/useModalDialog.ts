import { type RefObject, useEffect } from 'react';

/** Parameters of {@link useModalDialog}. */
export interface UseModalDialogParams {
  /** The `<dialog>` element to open and close. */
  dialogRef: RefObject<HTMLDialogElement | null>;
  /** Whether the dialog should be open. */
  open: boolean;
}

/**
 * Keeps a native `<dialog>` in step with the `open` state: `showModal()` makes the rest of the
 * page inert, traps the focus and handles Escape, and `close()` gives the focus back to the
 * element that had it. The dialog is closed when the component goes away.
 *
 * @param params The dialog element and its expected state.
 */
export function useModalDialog({ dialogRef, open }: UseModalDialogParams): void {
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    }
    if (!open && dialog.open) {
      dialog.close();
    }
    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [dialogRef, open]);
}
