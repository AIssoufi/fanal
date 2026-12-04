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
  /** Workspace of the user, with their role there. */
  workspace: SessionResponse['workspace'];
}

/** State of a refresh token of the mocks. */
export type MockRefreshTokenStatus = 'active' | 'replaced' | 'closed';

/** Refresh token handed out by the mocks. */
export interface MockRefreshToken {
  /** Id of the account whose session it renews. */
  accountId: string;
  /** Whether the session outlives the browser ("Rester connecté"). */
  persistent: boolean;
  /** Whether it can renew the session, was replaced by a renewal, or was closed. */
  status: MockRefreshTokenStatus;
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
 * State of the mocks of the `/auth` routes: the accounts, the refresh tokens, the password reset
 * links, and the cookie of the browser, which the mocks keep themselves since a mock cannot set
 * an `HttpOnly` cookie.
 */
export interface MockAuthState {
  /** Accounts that can sign in. */
  accounts: MockAccount[];
  /** Refresh tokens handed out, by their value. */
  refreshTokens: Map<string, MockRefreshToken>;
  /** Password reset links handed out, by their token. */
  resetLinks: Map<string, MockResetLink>;
  /** Refresh token of the cookie, or `undefined` when the browser has none. */
  cookie: string | undefined;
  /** Tokens handed out so far, to number the next one. */
  tokenCount: number;
}
