import type { ComponentPropsWithRef, MouseEvent, ReactNode } from 'react';

import { openNativePicker } from '../../utils/nativePicker';
import * as fieldStyles from '../Field/Field.css';
import { Field } from '../Field/Field';

/** Props of {@link TextField}: its own, then those of the native `<input>`. */
export interface TextFieldProps extends Omit<
  ComponentPropsWithRef<'input'>,
  'aria-invalid' | 'aria-describedby'
> {
  /**
   * Visible label, above the input. Required: the design system wants every field labelled,
   * since the outline alone does not tell what to enter.
   */
  label: string;
  /** Help shown under the input, such as a character count. Replaced by the error. */
  hint?: ReactNode;
  /** Error to correct, written as what to do. A blank value means no error. */
  error?: string;
  /** Class added to the field wrapper, to place it in its form. */
  className?: string;
}

/**
 * One-line text input with its visible label, for text, dates and times. A `readOnly` field
 * shows a value that cannot change, such as the time zone; `error` marks it invalid. A click
 * anywhere in a date or time field opens its picker, not only a click on its icon.
 */
export function TextField({
  label,
  hint,
  error,
  id,
  className,
  onClick,
  ...inputProps
}: TextFieldProps) {
  /** The `onClick` of the caller first, then the picker, unless the caller prevented it. */
  function handleClick(event: MouseEvent<HTMLInputElement>) {
    onClick?.(event);
    if (!event.defaultPrevented) {
      openNativePicker(event.currentTarget);
    }
  }

  return (
    <Field label={label} hint={hint} error={error} id={id} className={className}>
      {(controlProps) => (
        <input
          {...inputProps}
          {...controlProps}
          className={fieldStyles.control}
          onClick={handleClick}
        />
      )}
    </Field>
  );
}
