import type { ReactNode } from 'react';

import { isEmptyNode } from '../../utils/nodes';
import type { FieldMessage } from './types';

/** Parameters of {@link getFieldMessage}. */
export interface GetFieldMessageParams {
  /** Help shown under the field, such as "43 / 280 caractères sur X". */
  hint?: ReactNode;
  /** Error to correct. A blank or non-text value means no error. */
  error?: unknown;
}

/**
 * Picks what the hint line of a field shows: the error when there is one, else the hint.
 *
 * @param params The hint and the error of the field.
 * @returns Whether the field is invalid, and the message to show, if any.
 * @example
 * getFieldMessage({
 *   hint: '8 caractères minimum',
 *   error: 'Le mot de passe doit respecter les trois règles.',
 * });
 * // { isInvalid: true, message: 'Le mot de passe doit respecter les trois règles.' }
 */
export function getFieldMessage({ hint, error }: GetFieldMessageParams): FieldMessage {
  const hasError = typeof error === 'string' && error.trim() !== '';
  if (hasError) {
    return { isInvalid: true, message: error };
  }
  return { isInvalid: false, message: isEmptyNode(hint) ? undefined : hint };
}
