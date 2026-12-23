import type { ProblemIssue, SessionResponse } from '../../api/types';
import { DEFAULT_TIME_ZONE } from '../../constants/locale';
import { EMAIL_MAX_LENGTH } from '../../features/auth/constants/rules';
import {
  countCharacters,
  findLoginPasswordIssue,
  findNameIssue,
  findNewEmailIssue,
  findNewPasswordIssue,
  stripBlanks,
} from '../../features/auth/utils/rules';
import { toLoginSearch } from '../../router/utils/returnPath';
import {
  DEMO_ACCOUNT,
  DEMO_RESET_TOKEN,
  DEMO_VISITOR,
  GOOGLE_FAILURE_PARAMETER,
  GOOGLE_FAILURE_VALUE,
  LOGIN_PAGE_PATH,
  MOCK_ACCESS_TOKEN_LIFETIME_SECONDS,
  MOCK_ACCESS_TOKEN_PREFIX,
  MOCK_GOOGLE_SIGN_UP,
  MOCK_REFRESH_TOKEN_PREFIX,
  MOCK_SESSION_ID_PREFIX,
} from './constants';
import type { MockAccount, MockAuthState } from './types';

/**
 * Creates the state of the mocks as they start: the account of Camille, with its password reset
 * link (`DEMO_RESET_TOKEN`), then the shared demo account, and no cookie.
 *
 * @returns A new state.
 */
export function createMockAuthState(): MockAuthState {
  return {
    accounts: [
      { ...DEMO_ACCOUNT, workspace: { ...DEMO_ACCOUNT.workspace } },
      { ...DEMO_VISITOR, workspace: { ...DEMO_VISITOR.workspace } },
    ],
    refreshTokens: new Map(),
    sessions: new Map(),
    accessTokens: new Map(),
    resetLinks: new Map([[DEMO_RESET_TOKEN, { accountId: DEMO_ACCOUNT.id, status: 'active' }]]),
    cookie: undefined,
    googleSignUp: { ...MOCK_GOOGLE_SIGN_UP },
    deletionProof: undefined,
    tokenCount: 0,
  };
}

/**
 * Reads a body sent to the mocks as an object, whatever the client sent.
 *
 * @param body Parsed JSON body, of any shape.
 * @returns Its members, or none when it is not an object.
 */
export function readBodyMembers(body: unknown): Record<string, unknown> {
  const isObject = typeof body === 'object' && body !== null && !Array.isArray(body);
  return isObject ? (body as Record<string, unknown>) : {};
}

/** Parameters of {@link findTextIssues}. */
export interface FindTextIssuesParams {
  /** Members of the body. */
  members: Record<string, unknown>;
  /** Rule check of each text field of the body, by its name. */
  rules: Readonly<Record<string, (value: string) => string | undefined>>;
}

/**
 * Checks the text fields of a body as Pydantic does: a missing field, a value that is not text,
 * then the rules of the field.
 *
 * @param params The members of the body and the rules of each field.
 * @returns Each refused field with the code of its rule, as the `errors` of a 422.
 */
export function findTextIssues({ members, rules }: FindTextIssuesParams): ProblemIssue[] {
  return Object.entries(rules).flatMap(([field, findIssue]): ProblemIssue[] => {
    const value = members[field];
    if (value === undefined) {
      return [{ field, code: 'missing' }];
    }
    if (typeof value !== 'string') {
      return [{ field, code: 'string_type' }];
    }
    const code = findIssue(value);
    return code === undefined ? [] : [{ field, code }];
  });
}

/**
 * Checks the body of a sign-up as the API does.
 *
 * @param body Body sent to `POST /auth/signup`, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findSignupIssues(body: unknown): ProblemIssue[] {
  return findTextIssues({
    members: readBodyMembers(body),
    rules: {
      name: findNameIssue,
      email: findNewEmailIssue,
      password: findNewPasswordIssue,
      workspace_name: findNameIssue,
    },
  });
}

/**
 * Checks the body of a sign-in as the API does: an address of 320 characters at most and a
 * password; the API does not check the address is complete.
 *
 * @param body Body sent to `POST /auth/login`, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findLoginIssues(body: unknown): ProblemIssue[] {
  return findTextIssues({
    members: readBodyMembers(body),
    rules: {
      email: (email) => (countCharacters(email) > EMAIL_MAX_LENGTH ? 'string_too_long' : undefined),
      password: findLoginPasswordIssue,
    },
  });
}

/**
 * Turns an address into the one the API stores: without surrounding blanks, in lowercase.
 *
 * @param email Address as sent.
 * @returns The stored address.
 */
export function normalizeEmail(email: string): string {
  return stripBlanks(email).toLowerCase();
}

/**
 * Tells whether an address is the one of the shared demo account, Visiteur Démo, as the API does.
 *
 * @param email Address of an account, in any case.
 * @returns Whether it is `demo@maisonlumen.fr`.
 */
export function isMockDemoVisitor(email: string): boolean {
  return normalizeEmail(email) === DEMO_VISITOR.email;
}

/**
 * Tells whether an account of the mocks has a password, as `has_password` of the API does: an
 * account created with Google and the shared demo account have none, kept as an empty password.
 *
 * @param account Account of the mocks.
 * @returns Whether its password is not empty.
 * @example hasMockPassword(DEMO_ACCOUNT) // true
 */
export function hasMockPassword(account: Pick<MockAccount, 'password'>): boolean {
  return account.password !== '';
}

/**
 * Gives the sign-in page that a failed sign-in with Google leads to, as the API writes it:
 * `/connexion?echec=erreur`, with the page to come back to unless it is the dashboard.
 *
 * @param returnPath Page that the start asked for, of any type.
 * @returns The path of the sign-in page, with its search.
 * @example toGoogleFailurePage('/publier') // "/connexion?echec=erreur&retour=%2Fpublier"
 */
export function toGoogleFailurePage(returnPath: unknown): string {
  const search = new URLSearchParams({
    [GOOGLE_FAILURE_PARAMETER]: GOOGLE_FAILURE_VALUE,
    ...toLoginSearch(returnPath),
  });
  return `${LOGIN_PAGE_PATH}?${search.toString()}`;
}

/** Parameters of {@link openMockSession}. */
export interface OpenMockSessionParams {
  /** State of the mocks, whose cookie changes. */
  state: MockAuthState;
  /** Account that signs in. */
  account: MockAccount;
  /** Whether the session outlives the browser. */
  persistent: boolean;
  /**
   * Session that a renewal keeps. Left out, as for a sign-in or a sign-up, a new session opens,
   * started now.
   */
  sessionId?: string;
}

/**
 * Opens a session as the API does, or keeps it through a renewal: a new refresh token goes in the
 * cookie, and the session comes back with a new access token, which the `/me` routes then know.
 *
 * @param params The state, the account, how long the session lasts and the session to keep.
 * @returns The body of the session.
 */
export function openMockSession({
  state,
  account,
  persistent,
  sessionId,
}: OpenMockSessionParams): SessionResponse {
  state.tokenCount += 1;
  const number = String(state.tokenCount);
  const keptSessionId = sessionId ?? `${MOCK_SESSION_ID_PREFIX}${number}`;
  if (!state.sessions.has(keptSessionId)) {
    state.sessions.set(keptSessionId, {
      accountId: account.id,
      startedAt: new Date().toISOString(),
    });
  }
  const refreshToken = `${MOCK_REFRESH_TOKEN_PREFIX}${number}`;
  state.refreshTokens.set(refreshToken, {
    accountId: account.id,
    sessionId: keptSessionId,
    persistent,
    status: 'active',
  });
  state.cookie = refreshToken;
  const accessToken = `${MOCK_ACCESS_TOKEN_PREFIX}${number}`;
  state.accessTokens.set(accessToken, { accountId: account.id, sessionId: keptSessionId });
  return {
    access_token: accessToken,
    token_type: 'bearer',
    expires_in: MOCK_ACCESS_TOKEN_LIFETIME_SECONDS,
    user: {
      id: account.id,
      email: account.email,
      name: account.name,
      is_demo: isMockDemoVisitor(account.email),
      has_password: hasMockPassword(account),
    },
    workspace: account.workspace,
  };
}

/** Parameters of {@link closeEverySession}. */
export interface CloseEverySessionParams {
  /** State of the mocks. */
  state: MockAuthState;
  /** Id of the account whose sessions close. */
  accountId: string;
}

/**
 * Closes every session of an account, as the API does when a replaced token comes back.
 *
 * @param params The state and the account.
 */
export function closeEverySession({ state, accountId }: CloseEverySessionParams): void {
  state.refreshTokens.forEach((token) => {
    if (token.accountId === accountId) {
      token.status = 'closed';
    }
  });
}

/**
 * Renews the session of the cookie as the API does: an active token is replaced by a new one; a
 * replaced token that comes back closes every session of its user; a missing, unknown or closed
 * one is refused. A refusal drops the cookie.
 *
 * @param state State of the mocks.
 * @returns The renewed session, or `undefined` when the renewal is refused.
 */
export function renewMockSession(state: MockAuthState): SessionResponse | undefined {
  const token = state.cookie === undefined ? undefined : state.refreshTokens.get(state.cookie);
  const account = state.accounts.find(({ id }) => id === token?.accountId);
  const canRenew = token?.status === 'active' && account !== undefined;
  if (!canRenew) {
    if (token?.status === 'replaced') {
      closeEverySession({ state, accountId: token.accountId });
    }
    state.cookie = undefined;
    return undefined;
  }
  token.status = 'replaced';
  const { persistent, sessionId } = token;
  return openMockSession({ state, account, persistent, sessionId });
}

/**
 * Closes the session of the cookie, as a sign-out does, and drops the cookie.
 *
 * @param state State of the mocks.
 */
export function closeMockSession(state: MockAuthState): void {
  const token = state.cookie === undefined ? undefined : state.refreshTokens.get(state.cookie);
  if (token) {
    token.status = 'closed';
  }
  state.cookie = undefined;
}

/** Parameters of {@link readText}. */
interface ReadTextParams {
  /** Members of the body. */
  members: Record<string, unknown>;
  /** Name of the member. */
  field: string;
}

/**
 * Reads a text member of a body.
 *
 * @param params The members of the body and the name of the field.
 * @returns The text, or an empty text when the member is missing or not text.
 */
function readText({ members, field }: ReadTextParams): string {
  const value = members[field];
  return typeof value === 'string' ? value : '';
}

/**
 * Builds the account that a valid sign-up creates, as the API stores it: the names and the
 * address without surrounding blanks, the address in lowercase, the user admin of a new
 * workspace, in the time zone of Paris, their password chosen now.
 *
 * @param body Body of the sign-up, already checked by {@link findSignupIssues}.
 * @returns The new account.
 */
export function toMockAccount(body: unknown): MockAccount {
  const members = readBodyMembers(body);
  return {
    id: crypto.randomUUID(),
    email: normalizeEmail(readText({ members, field: 'email' })),
    name: stripBlanks(readText({ members, field: 'name' })),
    password: readText({ members, field: 'password' }),
    timeZone: DEFAULT_TIME_ZONE,
    passwordChangedAt: new Date().toISOString(),
    workspace: {
      id: crypto.randomUUID(),
      name: stripBlanks(readText({ members, field: 'workspace_name' })),
      role: 'admin',
      requires_review: false,
    },
  };
}

/** Parameters of {@link findMockAccount}. */
export interface FindMockAccountParams {
  /** State of the mocks. */
  state: MockAuthState;
  /** Address as sent, in any case. */
  email: string;
  /** Password, or `undefined` to find the account by its address alone. */
  password?: string;
}

/**
 * Finds the account of an address, and of a password when one is given.
 *
 * @param params The state, the address and the password.
 * @returns The account, or `undefined` when none matches.
 */
export function findMockAccount({
  state,
  email,
  password,
}: FindMockAccountParams): MockAccount | undefined {
  const address = normalizeEmail(email);
  return state.accounts.find((account) => {
    const isSameAddress = account.email === address;
    const isPasswordRight = password === undefined || account.password === password;
    return isSameAddress && isPasswordRight;
  });
}
