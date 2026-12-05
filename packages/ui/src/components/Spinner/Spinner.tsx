import { joinClassNames } from '../../utils/classNames';
import {
  SPINNER_ARC_PATH,
  SPINNER_RADIUS,
  SPINNER_STROKE_WIDTH,
  SPINNER_TRACK_OPACITY,
  SPINNER_VIEW_BOX,
} from './constants';
import * as styles from './Spinner.css';

/** Props of {@link Spinner}. */
export interface SpinnerProps {
  /** Class added to the mark, to change its size or its color. */
  className?: string;
}

/**
 * Turning mark of a wait, such as in a button that sends its request: an arc over a faint
 * circle, in the color of the text around it. It is decorative: the text next to it, or the
 * `aria-busy` of its container, tells the wait.
 *
 * @example <Spinner />
 */
export function Spinner({ className }: SpinnerProps) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={joinClassNames([styles.spinner, className])}
      viewBox={SPINNER_VIEW_BOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={SPINNER_STROKE_WIDTH}
      strokeLinecap="round"
    >
      <circle cx="12" cy="12" r={SPINNER_RADIUS} opacity={SPINNER_TRACK_OPACITY} />
      <path d={SPINNER_ARC_PATH} />
    </svg>
  );
}
