import type { ComponentPropsWithRef, ReactNode } from 'react';

import { Field } from '../Field/Field';
import * as styles from './TextArea.css';

/** Props of {@link TextArea}: its own, then those of the native `<textarea>`. */
export interface TextAreaProps extends Omit<
  ComponentPropsWithRef<'textarea'>,
  'aria-invalid' | 'aria-describedby'
> {
  /**
   * Visible label, above the text area. Required: the design system wants every field labelled,
   * since the outline alone does not tell what to enter.
   */
  label: string;
  /** Help shown under the text area, such as "43 / 280 caractères sur X". Replaced by the error. */
  hint?: ReactNode;
  /** Error to correct, written as what to do. A blank value means no error. */
  error?: string;
  /** Class added to the field wrapper, to place it in its form. */
  className?: string;
}

/**
 * Multi-line text input with its visible label, the text area variant of the TextField of the
 * design system. The user can make it taller; `error` marks it invalid.
 */
export function TextArea({ label, hint, error, id, className, ...textAreaProps }: TextAreaProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id} className={className}>
      {(controlProps) => (
        <textarea {...textAreaProps} {...controlProps} className={styles.textArea} />
      )}
    </Field>
  );
}
