/**
 * Account of the mocks of the API, to sign in during development: Camille Roux, admin of Maison
 * Lumen, as in the mockups. Its password is the example of the API documentation, of no account.
 */
export const DEMO_ACCOUNT = {
  id: '6f1d2c3b-4a5e-4f60-8a71-92b3c4d5e6f7',
  email: 'camille@maisonlumen.fr',
  name: 'Camille Roux',
  password: 'Lanterne2026',
  timeZone: 'Europe/Paris',
  // About three months before the mockups (3 December 2026), as the Profile mockup tells.
  passwordChangedAt: '2026-09-03T07:30:00Z',
  workspace: {
    id: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
    name: 'Maison Lumen',
    role: 'admin',
    requires_review: false,
  },
} as const;

/**
 * Shared demo account of the mocks, which "Essayer la démo" opens (`POST /auth/demo`): Visiteur
 * Démo, editor of Maison Lumen whose posts need no review, as the demo of the API. It has no
 * password, so it never signs in with the form.
 */
export const DEMO_VISITOR = {
  id: '3c9e7a51-2b4d-4e8f-9a06-1d5f7b8c9e20',
  email: 'demo@maisonlumen.fr',
  name: 'Visiteur Démo',
  password: '',
  timeZone: 'Europe/Paris',
  passwordChangedAt: '2026-09-03T07:30:00Z',
  workspace: { ...DEMO_ACCOUNT.workspace, role: 'editor', requires_review: false },
} as const;

/** Lifetime of an access token of the mocks, in seconds: 15 minutes, as the API. */
export const MOCK_ACCESS_TOKEN_LIFETIME_SECONDS = 900;

/** Start of the access tokens of the mocks, followed by a number. */
export const MOCK_ACCESS_TOKEN_PREFIX = 'mock-access-';

/** Start of the refresh tokens of the mocks, followed by a number. */
export const MOCK_REFRESH_TOKEN_PREFIX = 'mock-refresh-';

/** Start of the ids of the sessions of the mocks, followed by a number. */
export const MOCK_SESSION_ID_PREFIX = 'mock-session-';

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
  invalidAccessToken: {
    status: 401,
    code: 'invalid-access-token',
    title: 'Invalid access token',
  },
  invalidResetLink: {
    status: 400,
    code: 'invalid-reset-link',
    title: 'Invalid password reset link',
  },
  demoUnavailable: { status: 503, code: 'demo-unavailable', title: 'Demo unavailable' },
  googleSignInUnavailable: {
    status: 503,
    code: 'google-sign-in-unavailable',
    title: 'Sign-in with Google unavailable',
  },
  googleSignUpExpired: {
    status: 401,
    code: 'google-sign-up-expired',
    title: 'Sign-up with Google expired',
  },
  demoAccountLocked: { status: 403, code: 'demo-account-locked', title: 'Shared demo account' },
  googleProofMissing: {
    status: 409,
    code: 'google-proof-missing',
    title: 'No proof from Google',
  },
  googleProofExpired: {
    status: 409,
    code: 'google-proof-expired',
    title: 'Proof from Google expired',
  },
} as const;

/**
 * Sentences that refuse what the shared account of the demo may not do, the `detail` of
 * `MOCK_PROBLEMS.demoAccountLocked`, word for word those of `DemoLock` in
 * `fanal/domain/demo.py`: the app shows them as they are.
 */
export const MOCK_DEMO_LOCKS = {
  memberChange:
    'Compte de démonstration partagé\u00a0: les rôles ne se changent pas. Rien n’est changé.',
  invitation:
    'Compte de démonstration partagé\u00a0: personne ne peut être invité. Rien n’est envoyé.',
  networks:
    'Compte de démonstration partagé\u00a0: les réseaux connectés ne se changent pas. Rien n’est changé.',
  password:
    'Compte de démonstration partagé\u00a0: le mot de passe ne se change pas. Rien n’est changé.',
  email: 'Compte de démonstration partagé\u00a0: l’adresse ne se change pas. Rien n’est changé.',
  deletion: 'Compte de démonstration partagé\u00a0: il ne se supprime pas. Rien n’est supprimé.',
} as const;

/**
 * Google account that waits for its sign-up each time the mocks start, as if Google had just
 * verified it: in development, `/inscription/google` opens its step. An account created from it
 * ends it, as the API drops its cookie.
 */
export const MOCK_GOOGLE_SIGN_UP = { email: 'jade.morel@gmail.com', name: 'Jade Morel' } as const;

/** Start of the tokens of the password reset links of the mocks, followed by a number. */
export const MOCK_RESET_TOKEN_PREFIX = 'mock-reset-';

/**
 * Most characters of the token of a password reset link that the API reads, as
 * `RESET_TOKEN_MAX_LENGTH` of `fanal/api/auth/schemas.py`.
 */
export const RESET_TOKEN_MAX_LENGTH = 64;

/**
 * Token of the password reset link of the demo account, which works each time the mocks start:
 * in development, `/mot-de-passe-oublie?jeton=mock-reset-demo` opens the new password of Camille
 * Roux. The links that the mocks hand out die with the page, and opening a link reloads it.
 */
export const DEMO_RESET_TOKEN = 'mock-reset-demo';

/** Status of a session that opened with a sign-up. */
export const CREATED_STATUS = 201;

/** Status of a request for a password reset link, which answers no body. */
export const ACCEPTED_STATUS = 202;

/** Status of a sign-out, which answers no body. */
export const NO_CONTENT_STATUS = 204;

/** Sign-in page of the web app, where a failed sign-in with Google leads, as the API writes it. */
export const LOGIN_PAGE_PATH = '/connexion';

/** Parameter of the sign-in page that tells why the sign-in with Google failed. */
export const GOOGLE_FAILURE_PARAMETER = 'echec';

/**
 * Reason of the failure when Google verifies another address than the account of the session
 * expired dialog, as the API writes it: the generic `erreur`.
 */
export const GOOGLE_FAILURE_VALUE = 'erreur';
