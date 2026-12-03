import { useId } from 'react';

/** Suffix of the id of a field's hint, after the id of its control. */
const HINT_ID_SUFFIX = '-hint';

/** Ids that tie a field's label and hint to its control. */
export interface FieldIds {
  /** Id of the control, which the label points to. */
  controlId: string;
  /** Id of the hint line, which the control points to. */
  hintId: string;
}

/**
 * Gives the ids of a field: the id the caller chose for its control, else a generated one.
 *
 * @param id The id the caller chose, if any. A blank id is replaced by a generated one.
 * @returns The id of the control and the id of its hint.
 */
export function useFieldIds(id?: string): FieldIds {
  const generatedId = useId();
  const hasCallerId = typeof id === 'string' && id.trim() !== '';
  const controlId = hasCallerId ? id : generatedId;
  return { controlId, hintId: `${controlId}${HINT_ID_SUFFIX}` };
}
