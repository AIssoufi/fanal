import { Icon } from '@fanal/ui';
import type { ReactNode } from 'react';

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
      <Icon name="alert" className={styles.icon} />
      <span>{children}</span>
    </p>
  );
}
