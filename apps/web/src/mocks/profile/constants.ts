/**
 * Most characters of the name of a time zone that the API takes, as `TIME_ZONE_MAX_LENGTH` of
 * `fanal/domain/users.py`.
 */
export const TIME_ZONE_MAX_LENGTH = 64;

/** Fields of the body of `PATCH /me`, which the mocks check one by one. */
export const PROFILE_UPDATE_FIELDS = ['name', 'email', 'time_zone'] as const;

/**
 * Code of the error of a wrong password, on `current_password` or on the `password` of a deletion,
 * as the API names it.
 */
export const WRONG_PASSWORD_CODE = 'wrong_password';

/**
 * Code of the error of a current password left out by an account that has one, on
 * `current_password`, as the API names it.
 */
export const MISSING_CODE = 'missing';

/** Lifetime of the proof from Google before the deletion of an account: 5 minutes, as the API. */
export const MOCK_DELETION_PROOF_LIFETIME_MS = 5 * 60 * 1000;

/** Page where Google sends back a user who proves who they are, with the outcome of the API. */
export const MOCK_DELETION_CONFIRMED_PAGE = '/profil?suppression=confirme';
