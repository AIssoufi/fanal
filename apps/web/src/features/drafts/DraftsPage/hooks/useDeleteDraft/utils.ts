import { ApiError } from '../../../../../api/ApiError';
import { getProblemCode } from '../../../../../api/problems';
import { DELETION_OUTCOMES, type DeletionOutcome } from './constants';

/**
 * Tells what the failure of a deletion means for the user.
 *
 * @param error Error of `deletePost`.
 * @returns `gone` when another member deleted the draft first, `locked` when it left the drafts,
 *   `failed` otherwise, such as a lost connection or a server error.
 */
export function toDeletionOutcome(error: unknown): DeletionOutcome {
  if (!(error instanceof ApiError)) {
    return DELETION_OUTCOMES.failed;
  }
  const code = getProblemCode(error);
  if (code === 'post-not-found') {
    return DELETION_OUTCOMES.gone;
  }
  return code === 'post-not-editable' ? DELETION_OUTCOMES.locked : DELETION_OUTCOMES.failed;
}
