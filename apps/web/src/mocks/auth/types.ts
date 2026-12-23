import type { SessionResponse } from '../../api/types';

/** Account known to the mocks of the API. */
export interface MockAccount {
  /** Id of the user. */
  id: string;
  /** Address, in lowercase, without surrounding blanks. */
  email: string;
  /** Name of the user. */
  name: string;
  /** Password, in clear: the mocks only run in development and in the tests. */
  password: string;
  /** IANA time zone that the dates of the interface follow, such as `Europe/Paris`. */
  timeZone: string;
  /** When the user last chose their password, in ISO 8601, UTC. */
  passwordChangedAt: string;
  /** Workspace of the user, with their role there. */
  workspace: SessionResponse['workspace'];
}

/** State of a refresh token of the mocks. */
export type MockRefreshTokenStatus = 'active' | 'replaced' | 'closed';

/** Refresh token handed out by the mocks. */
export interface MockRefreshToken {
  /** Id of the account whose session it renews. */
  accountId: string;
  /** Id of the session that it renews, which the tokens that replace one another keep. */
  sessionId: string;
  /** Whether the session outlives the browser ("Rester connecté"). */
  persistent: boolean;
  /** Whether it can renew the session, was replaced by a renewal, or was closed. */
  status: MockRefreshTokenStatus;
}

/** Session of the mocks, opened by a sign-in or a sign-up, which its renewals keep. */
export interface MockSession {
  /** Id of the account of the session. */
  accountId: string;
  /** When the session opened, in ISO 8601, UTC. */
  startedAt: string;
}

/** Access token handed out by the mocks, which the `/me` routes read. */
export interface MockAccessToken {
  /** Id of the account of the token. */
  accountId: string;
  /** Id of the session that handed it out. */
  sessionId: string;
}

/** State of a password reset link of the mocks. */
export type MockResetLinkStatus = 'active' | 'used' | 'replaced';

/** Password reset link handed out by the mocks, which never expires, unlike those of the API. */
export interface MockResetLink {
  /** Id of the account whose password it resets. */
  accountId: string;
  /** Whether it can still reset the password, served once, or gave way to a newer request. */
  status: MockResetLinkStatus;
}

/**
 * State of the mocks of the `/auth` and `/me` routes: the accounts, the sessions and their
 * tokens, the password reset links, and the cookie of the browser, which the mocks keep
 * themselves since a mock cannot set an `HttpOnly` cookie.
 */
export interface MockAuthState {
  /** Accounts that can sign in. */
  accounts: MockAccount[];
  /** Refresh tokens handed out, by their value. */
  refreshTokens: Map<string, MockRefreshToken>;
  /** Sessions opened, by their id. */
  sessions: Map<string, MockSession>;
  /** Access tokens handed out, by their value. They never expire, unlike those of the API. */
  accessTokens: Map<string, MockAccessToken>;
  /** Password reset links handed out, by their token. */
  resetLinks: Map<string, MockResetLink>;
  /** Refresh token of the cookie, or `undefined` when the browser has none. */
  cookie: string | undefined;
  /**
   * Address that Google verified without an account, as the cookie of a sign-up with Google keeps
   * it; `undefined` once the account is created.
   */
  googleSignUp: MockGoogleSignUp | undefined;
  /**
   * Proof from Google that a user is who they are, before they delete their account, as its cookie
   * keeps it; `undefined` without one, or once it served.
   */
  deletionProof: MockDeletionProof | undefined;
  /** Tokens handed out so far, to number the next one. */
  tokenCount: number;
}

/** Proof from Google that the mocks keep before the deletion of an account. */
export interface MockDeletionProof {
  /** Id of the account that Google confirmed. */
  accountId: string;
  /** When Google confirmed it, in milliseconds since the epoch. */
  provenAt: number;
}

/** Google account of a sign-up with Google that the mocks keep, as `GET /auth/google/signup`. */
export interface MockGoogleSignUp {
  /** Address that Google verified. */
  email: string;
  /** Name that Google gave, or `null`. */
  name: string | null;
}
