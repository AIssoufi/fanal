/**
 * Account of the mocks of the API, to sign in during development: Camille Roux, admin of Maison
 * Lumen, as in the mockups. Its password is the example of the API documentation, of no account.
 */
export const DEMO_ACCOUNT = {
  id: '6f1d2c3b-4a5e-4f60-8a71-92b3c4d5e6f7',
  email: 'camille@maisonlumen.fr',
  name: 'Camille Roux',
  password: 'Lanterne2026',
  workspace: {
    id: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
    name: 'Maison Lumen',
    role: 'admin',
  },
} as const;

/** Lifetime of an access token of the mocks, in seconds: 15 minutes, as the API. */
export const MOCK_ACCESS_TOKEN_LIFETIME_SECONDS = 900;

/** Start of the access tokens of the mocks, followed by a number. */
export const MOCK_ACCESS_TOKEN_PREFIX = 'mock-access-';

/** Start of the refresh tokens of the mocks, followed by a number. */
export const MOCK_REFRESH_TOKEN_PREFIX = 'mock-refresh-';

/** Media type of an error body of the API. */
export const PROBLEM_MEDIA_TYPE = 'application/problem+json';

/** Problems that the `/auth` routes answer, with their status and title, as the API. */
export const MOCK_PROBLEMS = {
  invalidRequest: { status: 422, code: 'invalid-request', title: 'Invalid request' },
  invalidCredentials: {
    status: 401,
    code: 'invalid-credentials',
    title: 'Wrong e-mail address or password',
  },
  emailTaken: { status: 409, code: 'email-taken', title: 'E-mail address already used' },
  invalidSession: { status: 401, code: 'invalid-session', title: 'Session closed' },
} as const;

/** Status of a session that opened with a sign-up. */
export const CREATED_STATUS = 201;

/** Status of a sign-out, which answers no body. */
export const NO_CONTENT_STATUS = 204;
