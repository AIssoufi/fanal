import type { ReactNode } from 'react';

import { joinClassNames } from '../../utils/classNames';
import * as styles from './Field.css';
import { useFieldIds } from './hooks/useFieldIds/useFieldIds';
import type { FieldControlProps } from './types';
import { getFieldMessage } from './utils';

/** Props of {@link Field}. */
export interface FieldProps {
  /**
   * Visible label, above the control. Required: the design system wants every field labelled,
   * since the outline alone does not tell what to enter.
   */
  label: string;
  /** Help shown under the control. Replaced by the error when there is one. */
  hint?: ReactNode;
  /** Error to correct, written as what to do. A blank value means no error. */
  error?: string;
  /** Id of the control. A unique id is generated when it is missing. */
  id?: string;
  /** Class added to the wrapper, to place the field in its form. */
  className?: string;
  /** Renders the control, spreading the attributes that tie it to the label and the hint. */
  children?: (controlProps: FieldControlProps) => ReactNode;
}

/**
 * Frame of a form field: the label above, the control, then the hint or the error below. It
 * ties them together with ids, and marks the control invalid when there is an error.
 */
export function Field({ label, hint, error, id, className, children }: FieldProps) {
  const { controlId, hintId } = useFieldIds(id);
  const { isInvalid, message } = getFieldMessage({ hint, error });
  const hasMessage = message !== undefined;

  return (
    <div className={joinClassNames([styles.field, className])}>
      <label className={styles.label} htmlFor={controlId}>
        {label}
      </label>
      {children?.({
        id: controlId,
        'aria-invalid': isInvalid ? true : undefined,
        'aria-describedby': hasMessage ? hintId : undefined,
      })}
      {hasMessage && (
        <span id={hintId} className={isInvalid ? styles.error : styles.hint}>
          {message}
        </span>
      )}
    </div>
  );
}
