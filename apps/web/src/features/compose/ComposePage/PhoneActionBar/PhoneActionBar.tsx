import { Button } from '@fanal/ui';
import { useId } from 'react';

import * as styles from './PhoneActionBar.css';

/** Props of {@link PhoneActionBar}. */
export interface PhoneActionBarProps {
  /** Label of the button, such as « Programmer sur 3 comptes »; the bar stays out without one. */
  label?: string;
  /**
   * Whether the button waits, while the draft loads or the post leaves.
   *
   * @default false
   */
  disabled?: boolean;
  /** Called when the user presses the button. */
  onAction?: () => void;
  /**
   * Sentence under the button, which describes it, such as « Un administrateur relira cette
   * publication avant son envoi. ». None by default.
   */
  note?: string;
}

/**
 * Bar at the bottom of the editor on a phone, from the MobileCompose mockup, which stays on screen
 * while the page scrolls: the primary button of the mode, across the screen, with an optional
 * sentence under it. Renders nothing without a label.
 */
export function PhoneActionBar({ label, disabled = false, onAction, note }: PhoneActionBarProps) {
  const noteId = useId();
  const hasLabel = label !== undefined && label.trim() !== '';
  if (!hasLabel) {
    return null;
  }
  const hasNote = note !== undefined && note.trim() !== '';

  return (
    <div className={styles.bar}>
      <Button
        variant="primary"
        disabled={disabled}
        onClick={onAction}
        aria-describedby={hasNote ? noteId : undefined}
        className={styles.button}
      >
        {label}
      </Button>
      {hasNote && (
        <p id={noteId} className={styles.note}>
          {note}
        </p>
      )}
    </div>
  );
}
