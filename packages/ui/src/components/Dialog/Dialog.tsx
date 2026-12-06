import { type ReactNode, type SyntheticEvent, useEffect, useId, useRef } from 'react';

import { joinClassNames } from '../../utils/classNames';
import { isEmptyNode } from '../../utils/nodes';
import { IconButton } from '../IconButton/IconButton';
import { CLOSE_LABEL, DIALOG_ICON_POSITIONS } from './constants';
import * as styles from './Dialog.css';
import { useModalDialog } from './hooks/useModalDialog/useModalDialog';
import type { DialogIconPosition, DialogSize } from './types';

/** Props of {@link Dialog}. */
export interface DialogProps {
  /**
   * Whether the dialog is open. The caller owns this state and sets it back to `false` in
   * `onClose`.
   *
   * @default false
   */
  open?: boolean;
  /** Called when the user asks to close: the close button, Escape, or a close by the browser. */
  onClose?: () => void;
  /** Title of the dialog, such as "Créer un fil". Required: it is the accessible name. */
  title: string;
  /**
   * Mark above the title, such as the clock of "Votre session a expiré". It should be decorative,
   * like an `Icon` without a label: the title says what the dialog is about.
   */
  icon?: ReactNode;
  /**
   * Place of the mark: above the title, or beside the title and the description, such as the
   * badge of the network of "Paramètres du compte". An unknown value places it above.
   *
   * @default 'top'
   */
  iconPosition?: DialogIconPosition;
  /** Sentence under the title; for an alert, the question it asks. */
  description?: ReactNode;
  /** Content of the dialog, such as a form. */
  children?: ReactNode;
  /** Buttons at the bottom, the safe one first: "Garder le brouillon", then "Supprimer". */
  actions?: ReactNode;
  /**
   * Makes it an alert dialog (`alertdialog`), for an urgent question that needs an answer, such
   * as a deletion.
   *
   * @default false
   */
  alert?: boolean;
  /**
   * Whether the close button and Escape can close the dialog. An alert dialog waits for one of
   * its actions by default.
   *
   * @default !alert
   */
  dismissible?: boolean;
  /**
   * Width of the dialog. An unknown size renders the medium width.
   *
   * @default 'md'
   */
  size?: DialogSize;
  /**
   * Whether the title takes the focus as the dialog opens, instead of the first control: for a
   * dialog that reports what happened before it offers anything, such as « La démo a été remise à
   * zéro ».
   *
   * @default false
   */
  focusTitle?: boolean;
  /** Class added to the dialog. */
  className?: string;
}

/**
 * Modal dialog on a veil, built on the native `<dialog>`: the page behind becomes inert and stays
 * still under the wheel (`html:has(dialog:modal)` of the global styles), the focus stays inside,
 * and it goes back to where it was when the dialog closes. Its title names
 * it; its description, when given, describes it. A mark, such as an icon, may sit above the
 * title or beside it. The focus goes to the first control, or to the title with `focusTitle`.
 */
export function Dialog({
  open = false,
  onClose,
  title,
  icon,
  iconPosition = 'top',
  description,
  children,
  actions,
  alert = false,
  dismissible = !alert,
  size = 'md',
  focusTitle = false,
  className,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const { isOwnClose } = useModalDialog({ dialogRef, open });

  // After the effect of `useModalDialog`, which opens the dialog and focuses its first control.
  useEffect(() => {
    if (open && focusTitle) {
      titleRef.current?.focus();
    }
  }, [open, focusTitle]);

  const hasDescription = !isEmptyNode(description);
  const markPosition = DIALOG_ICON_POSITIONS.includes(iconPosition) ? iconPosition : 'top';

  /** Escape: the dialog closes only through the caller's state, and only when dismissible. */
  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    if (dismissible) {
      onClose?.();
    }
  }

  /** A close the caller did not ask for, such as a form with `method="dialog"`. */
  function handleNativeClose() {
    const isAskedByBrowser = !isOwnClose();
    if (open && isAskedByBrowser) {
      onClose?.();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      role={alert ? 'alertdialog' : undefined}
      aria-labelledby={titleId}
      aria-describedby={hasDescription ? descriptionId : undefined}
      className={joinClassNames([styles.dialogRecipe({ size }), className])}
      onCancel={handleCancel}
      onClose={handleNativeClose}
    >
      <div className={styles.head}>
        <div className={styles.headTextRecipe({ iconPosition: markPosition })}>
          {!isEmptyNode(icon) && (
            <div className={styles.iconRecipe({ iconPosition: markPosition })}>{icon}</div>
          )}
          <h2
            ref={titleRef}
            id={titleId}
            tabIndex={focusTitle ? -1 : undefined}
            className={styles.title}
          >
            {title}
          </h2>
          {hasDescription && (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          )}
        </div>
        {dismissible && <IconButton label={CLOSE_LABEL} icon="close" onClick={onClose} />}
      </div>
      {!isEmptyNode(children) && <div className={styles.body}>{children}</div>}
      {!isEmptyNode(actions) && <div className={styles.footer}>{actions}</div>}
    </dialog>
  );
}
