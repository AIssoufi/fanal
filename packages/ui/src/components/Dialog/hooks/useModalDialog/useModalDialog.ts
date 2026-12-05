import { type RefObject, useCallback, useEffect, useRef } from 'react';

/** Parameters of {@link useModalDialog}. */
export interface UseModalDialogParams {
  /** The `<dialog>` element to open and close. */
  dialogRef: RefObject<HTMLDialogElement | null>;
  /** Whether the dialog should be open. */
  open: boolean;
}

/** What {@link useModalDialog} gives to the component of the dialog. */
export interface ModalDialogControls {
  /**
   * Tells whether a `close` event of the dialog comes from the hook itself, and forgets it: call
   * it in the `onClose` handler of the `<dialog>`, which then tells the caller only of the closes
   * that the browser made, such as a form with `method="dialog"`.
   */
  isOwnClose: () => boolean;
}

/**
 * Keeps a native `<dialog>` in step with the `open` state: `showModal()` makes the rest of the
 * page inert, traps the focus and handles Escape, and `close()` gives the focus back to the
 * element that had it. The dialog is closed when the component goes away.
 *
 * The hook closes the dialog itself between the two runs of the effects of development too, then
 * opens it again; browsers send the `close` event of that close later, once it is open again.
 * Each close of the hook is remembered until its event arrives, so that the component does not
 * take it for one of the browser and close a dialog that mounted open.
 *
 * @param params The dialog element and its expected state.
 * @returns How to tell the closes of the hook apart.
 */
export function useModalDialog({ dialogRef, open }: UseModalDialogParams): ModalDialogControls {
  const ownCloseRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return undefined;
    }
    if (open && !dialog.open) {
      dialog.showModal();
    }
    if (!open && dialog.open) {
      ownCloseRef.current = true;
      dialog.close();
    }
    return () => {
      if (dialog.open) {
        ownCloseRef.current = true;
        dialog.close();
      }
    };
  }, [dialogRef, open]);

  const isOwnClose = useCallback(() => {
    const isOwn = ownCloseRef.current;
    ownCloseRef.current = false;
    return isOwn;
  }, []);

  return { isOwnClose };
}
