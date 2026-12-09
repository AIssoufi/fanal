import { GOOGLE_TEXTS } from '../constants/google';
import * as styles from './GoogleMark.css';

/** Props of {@link GoogleMark}. */
export interface GoogleMarkProps {
  /** Class added to the mark, to place it, such as the margin before the label of a button. */
  className?: string;
}

/**
 * Mark of Google, a « G » in a circle, as « Continuer avec Google » of the Login mockup draws it,
 * also in the identity box of the step of the sign-up with Google. It is hidden from screen
 * readers: the text next to it names Google.
 */
export function GoogleMark({ className }: GoogleMarkProps) {
  const classNames = [styles.mark, className].filter(Boolean).join(' ');

  return (
    <span aria-hidden="true" className={classNames}>
      {GOOGLE_TEXTS.mark}
    </span>
  );
}
