import { ApiError } from '../../../api/ApiError';
import { getProblemCode } from '../../../api/problems';
import { AUTH_PROBLEM_CODES, TOO_MANY_REQUESTS_STATUS } from '../constants/problems';
import type { DemoError } from '../types';

/**
 * Tells why the demo session did not open, to pick the message under "Essayer la démo".
 *
 * @param error Error of `openDemoSession`, of any kind.
 * @returns `unavailable` for a 503 `demo-unavailable`, `tooMany` for a 429, and `failed` for any
 *   other answer of the API or a lost network.
 * @example getDemoError(new ApiError({ status: 429 })) // "tooMany"
 */
export function getDemoError(error: unknown): DemoError {
  if (!(error instanceof ApiError)) {
    return 'failed';
  }
  if (getProblemCode(error) === AUTH_PROBLEM_CODES.demoUnavailable) {
    return 'unavailable';
  }
  if (error.status === TOO_MANY_REQUESTS_STATUS) {
    return 'tooMany';
  }
  return 'failed';
}
