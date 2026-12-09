import type { MISSING_CODE, WRONG_PASSWORD_CODE } from './constants';

/**
 * Why the mocks refuse the current password of `POST /me/password`, as the code of the API on
 * `current_password`: left out by an account that has one, or wrong.
 */
export type CurrentPasswordRefusal = typeof MISSING_CODE | typeof WRONG_PASSWORD_CODE;
