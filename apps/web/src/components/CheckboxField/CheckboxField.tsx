import type { ComponentPropsWithRef, ReactNode } from 'react';

import * as styles from './CheckboxField.css';
import { CHECKBOX_FIELD_SIZES, type CheckboxFieldSize } from './constants';

/** Props of {@link CheckboxField}: its own, then those of the native box. */
export interface CheckboxFieldProps extends Omit<ComponentPropsWithRef<'input'>, 'type' | 'size'> {
  /** Label of the box, which ticks it when clicked. It may hold links. */
  children?: ReactNode;
  /**
   * Text size of the label: `body` for a choice such as "Rester connecté sur cet ordinateur",
   * `small` for a longer text such as the terms, `label` for a setting in a row of a list, such
   * as "Validation requise avant publication" of a member. An unknown value renders `body`.
   *
   * @default 'body'
   */
  size?: CheckboxFieldSize;
}

/**
 * Native check box with its label, the whole row clickable, for the boxes of the sign-in and
 * sign-up forms and the settings of the team. It takes every prop of the input, so `register()`
 * of React Hook Form spreads on it.
 */
export function CheckboxField({ children, size = 'body', ...inputProps }: CheckboxFieldProps) {
  const rowSize = CHECKBOX_FIELD_SIZES.includes(size) ? size : 'body';

  return (
    <label className={styles.row({ size: rowSize })}>
      <input {...inputProps} type="checkbox" className={styles.box} />
      <span>{children}</span>
    </label>
  );
}
