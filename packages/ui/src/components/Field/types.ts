import type { ReactNode } from 'react';

/** Attributes that a {@link Field} gives to its control, to tie it to its label and its hint. */
export interface FieldControlProps {
  /** Id of the control, which the label points to. */
  id: string;
  /** `true` when the field has an error, so assistive technologies announce it as invalid. */
  'aria-invalid': true | undefined;
  /** Id of the hint or of the error message, when the field shows one. */
  'aria-describedby': string | undefined;
}

/** What the hint line of a field shows. */
export interface FieldMessage {
  /** Whether the field holds an error. */
  isInvalid: boolean;
  /** The error message, else the hint, or `undefined` when there is nothing to show. */
  message: ReactNode;
}
