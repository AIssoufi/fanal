import { AUTHORIZATION_HEADER, BEARER_SCHEME } from '../../api/session/constants';
import type { ProblemIssue, ProfileResponse } from '../../api/types';
import {
  countCharacters,
  findLoginPasswordIssue,
  findNameIssue,
  findNewEmailIssue,
  findNewPasswordIssue,
  stripBlanks,
} from '../../features/auth/utils/rules';
import type { MockAccount, MockAuthState } from '../auth/types';
import {
  findMockAccount,
  findTextIssues,
  isMockDemoVisitor,
  normalizeEmail,
  readBodyMembers,
} from '../auth/utils';
import { PROFILE_UPDATE_FIELDS, TIME_ZONE_MAX_LENGTH } from './constants';

/** Account and session of the access token of a request. */
export interface MockCaller {
  /** Account of the token. */
  account: MockAccount;
  /** Session that handed the token out. */
  sessionId: string;
}

/** Parameters of {@link findMockCaller}. */
export interface FindMockCallerParams {
  /** State of the mocks. */
  state: MockAuthState;
  /** Request received by a mock of a `/me` route. */
  request: Request;
}

/**
 * Finds who calls a `/me` route, from the access token of its `Authorization` header, as the API
 * does. The tokens of the mocks never expire.
 *
 * @param params The state and the request.
 * @returns The account and the session of the token, or `undefined` for a missing, malformed or
 *   unknown token, or one whose account is gone.
 */
export function findMockCaller({ state, request }: FindMockCallerParams): MockCaller | undefined {
  const [scheme, token, ...rest] = (request.headers.get(AUTHORIZATION_HEADER) ?? '').split(' ');
  const isBearerToken = scheme === BEARER_SCHEME && token !== undefined && rest.length === 0;
  if (!isBearerToken) {
    return undefined;
  }
  const accessToken = state.accessTokens.get(token);
  const account = state.accounts.find(({ id }) => id === accessToken?.accountId);
  if (!accessToken || !account) {
    return undefined;
  }
  return { account, sessionId: accessToken.sessionId };
}

/** Parameters of {@link toMockProfile}. */
export interface ToMockProfileParams extends MockCaller {
  /** State of the mocks, which knows when the session started. */
  state: MockAuthState;
}

/**
 * Builds the profile that `GET /me` answers, as the API does.
 *
 * @param params The state, the account and the session of the caller.
 * @returns The profile, with the start of the session, or `null` when the mocks do not know it.
 */
export function toMockProfile({ state, account, sessionId }: ToMockProfileParams): ProfileResponse {
  return {
    id: account.id,
    email: account.email,
    name: account.name,
    time_zone: account.timeZone,
    password_changed_at: account.passwordChangedAt,
    session_started_at: state.sessions.get(sessionId)?.startedAt ?? null,
    is_demo: isMockDemoVisitor(account.email),
  };
}

/**
 * Tells whether a name is a time zone that the browser can convert dates to, which stands for
 * the time zones that the API knows.
 *
 * @param timeZone Name as sent, such as `Europe/Paris`.
 * @returns Whether the time zone is known.
 * @example isKnownTimeZone('Europe/Lumen') // false
 */
export function isKnownTimeZone(timeZone: string): boolean {
  if (timeZone === '') {
    return false;
  }
  try {
    new Intl.DateTimeFormat(undefined, { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Finds the rule that a time zone breaks, in the order the API checks them: the length, then
 * whether the time zone exists.
 *
 * @param timeZone Name as sent.
 * @returns The rule broken, or `undefined` for a known time zone.
 * @example findTimeZoneIssue('Europe/Lumen') // "unknown_time_zone"
 */
export function findTimeZoneIssue(timeZone: string): string | undefined {
  if (countCharacters(timeZone) > TIME_ZONE_MAX_LENGTH) {
    return 'string_too_long';
  }
  return isKnownTimeZone(timeZone) ? undefined : 'unknown_time_zone';
}

/** Rule check of each field of the body of `PATCH /me`. */
const PROFILE_UPDATE_RULES: Readonly<
  Record<(typeof PROFILE_UPDATE_FIELDS)[number], (value: string) => string | undefined>
> = {
  name: findNameIssue,
  email: findNewEmailIssue,
  time_zone: findTimeZoneIssue,
};

/**
 * Checks the body of `PATCH /me` as the API does: each field may be left out or `null`, and is
 * otherwise a text that follows its rules.
 *
 * @param body Body sent, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findProfileUpdateIssues(body: unknown): ProblemIssue[] {
  const members = readBodyMembers(body);
  return PROFILE_UPDATE_FIELDS.flatMap((field): ProblemIssue[] => {
    const value = members[field];
    const isLeftOut = value === undefined || value === null;
    if (isLeftOut) {
      return [];
    }
    if (typeof value !== 'string') {
      return [{ field, code: 'string_type' }];
    }
    const code = PROFILE_UPDATE_RULES[field](value);
    return code === undefined ? [] : [{ field, code }];
  });
}

/**
 * Reads a text member of the body of `PATCH /me`.
 *
 * @param value Member of the body, of any type.
 * @returns The text, or `undefined` when the member is left out, `null` or not text.
 */
function readOptionalText(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** Parameters of {@link findAddressOwner}. */
export interface FindAddressOwnerParams {
  /** State of the mocks. */
  state: MockAuthState;
  /** Account that asks for the address. */
  account: MockAccount;
  /** Body of `PATCH /me`, already checked by {@link findProfileUpdateIssues}. */
  body: unknown;
}

/**
 * Finds another account that uses the address of the body, which the API refuses with a 409.
 *
 * @param params The state, the account that changes and the body.
 * @returns The other account, or `undefined` when the address stays or is free.
 */
export function findAddressOwner({
  state,
  account,
  body,
}: FindAddressOwnerParams): MockAccount | undefined {
  const email = readOptionalText(readBodyMembers(body).email);
  if (email === undefined) {
    return undefined;
  }
  const owner = findMockAccount({ state, email });
  return owner === account ? undefined : owner;
}

/** Parameters of {@link updateMockProfile}. */
export interface UpdateMockProfileParams {
  /** Account to change. */
  account: MockAccount;
  /** Body of `PATCH /me`, already checked by {@link findProfileUpdateIssues}. */
  body: unknown;
}

/**
 * Changes the values of the profile that the body gives, as the API stores them: the name without
 * its surrounding blanks, the address in lowercase. A value left out or `null` stays.
 *
 * @param params The account and the body.
 */
export function updateMockProfile({ account, body }: UpdateMockProfileParams): void {
  const members = readBodyMembers(body);
  const name = readOptionalText(members.name);
  const email = readOptionalText(members.email);
  const timeZone = readOptionalText(members.time_zone);
  if (name !== undefined) {
    account.name = stripBlanks(name);
  }
  if (email !== undefined) {
    account.email = normalizeEmail(email);
  }
  if (timeZone !== undefined) {
    account.timeZone = timeZone;
  }
}

/**
 * Checks the body of `POST /me/password` as the API does: a current password, then a new one that
 * follows the rules.
 *
 * @param body Body sent, of any shape.
 * @returns The refused fields, empty when the body is valid.
 */
export function findPasswordChangeIssues(body: unknown): ProblemIssue[] {
  return findTextIssues({
    members: readBodyMembers(body),
    rules: { current_password: findLoginPasswordIssue, new_password: findNewPasswordIssue },
  });
}

/** Parameters of {@link changeMockPassword}. */
export interface ChangeMockPasswordParams extends MockCaller {
  /** State of the mocks, whose sessions close. */
  state: MockAuthState;
  /** Body of `POST /me/password`, already checked by {@link findPasswordChangeIssues}. */
  body: unknown;
}

/**
 * Changes the password of the caller as the API does, once their current password is right: the
 * new one is chosen now, and every other session of the account closes; the session of the call
 * stays.
 *
 * @param params The state, the caller and the body.
 * @returns Whether the password changed: `false` when the current password is wrong.
 */
export function changeMockPassword({
  state,
  account,
  sessionId,
  body,
}: ChangeMockPasswordParams): boolean {
  const members = readBodyMembers(body);
  if (members.current_password !== account.password) {
    return false;
  }
  account.password = String(members.new_password);
  account.passwordChangedAt = new Date().toISOString();
  state.refreshTokens.forEach((token) => {
    const isOtherSessionOfAccount = token.accountId === account.id && token.sessionId !== sessionId;
    if (isOtherSessionOfAccount) {
      token.status = 'closed';
    }
  });
  return true;
}
