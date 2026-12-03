import type { ReactNode } from 'react';

import { ALERT_ICON_GRID_PX, ALERT_ICON_MARK_PATH, ALERT_ICON_STROKE_WIDTH } from './constants';
import * as styles from './FormAlert.css';

/** Props of {@link FormAlert}. */
export interface FormAlertProps {
  /** Error to tell, written as what happened or what to do. Nothing renders without it. */
  children?: ReactNode;
}

/**
 * Error of a whole form, such as a wrong password or a server that does not answer, shown under
 * its button. It is an alert, so screen readers announce it as soon as it appears.
 */
export function FormAlert({ children }: FormAlertProps) {
  const hasMessage = children !== undefined && children !== null && children !== '';
  if (!hasMessage) {
    return null;
  }

  return (
    <p role="alert" className={styles.alert}>
      <svg
        aria-hidden="true"
        focusable="false"
        className={styles.icon}
        viewBox={`0 0 ${String(ALERT_ICON_GRID_PX)} ${String(ALERT_ICON_GRID_PX)}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={ALERT_ICON_STROKE_WIDTH}
        strokeLinecap="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d={ALERT_ICON_MARK_PATH} />
      </svg>
      <span>{children}</span>
    </p>
  );
}
