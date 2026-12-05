import { Button } from '@fanal/ui';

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
}

/**
 * Bar at the bottom of the editor on a phone, from the MobileCompose mockup, which stays on screen
 * while the page scrolls: the primary button of the mode, across the screen. Renders nothing
 * without a label.
 */
export function PhoneActionBar({ label, disabled = false, onAction }: PhoneActionBarProps) {
  const hasLabel = label !== undefined && label.trim() !== '';
  if (!hasLabel) {
    return null;
  }

  return (
    <div className={styles.bar}>
      <Button variant="primary" disabled={disabled} onClick={onAction} className={styles.button}>
        {label}
      </Button>
    </div>
  );
}
