import { ApiError } from './ApiError';
import {
  DEMO_ACCOUNT_LOCKED_PROBLEM,
  PROBLEM_TEXT_MEMBERS,
  PROBLEM_TYPE_BASE,
  RETRY_AFTER_SECONDS,
} from './constants';
import type { ProblemDetails, ProblemIssue } from './types';

/**
 * Tells whether a value is a plain object whose members can be read.
 *
 * @param value Value to check.
 * @returns Whether it is an object, and not an array.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Tells whether a value is an item of the `errors` of a 422: a field and a code, both text.
 *
 * @param value Item of the list, of any shape.
 * @returns Whether it names a field and the rule it broke.
 */
function isProblemIssue(value: unknown): value is ProblemIssue {
  if (!isRecord(value)) {
    return false;
  }
  return typeof value.field === 'string' && typeof value.code === 'string';
}

/**
 * Reads the `errors` of a 422 problem: each refused value, with its field and the rule it broke.
 *
 * @param errors Member `errors` of the body, of any shape.
 * @returns The valid items, with their field and code only, or `undefined` when there is none.
 * @example parseProblemIssues([{ field: 'password', code: 'password_rules', message: '…' }])
 * // [{ field: 'password', code: 'password_rules' }]
 */
export function parseProblemIssues(errors: unknown): ProblemIssue[] | undefined {
  if (!Array.isArray(errors)) {
    return undefined;
  }
  const issues = errors
    .filter(isProblemIssue)
    .map(({ field, code }): ProblemIssue => ({ field, code }));
  return issues.length > 0 ? issues : undefined;
}

/**
 * Reads the problem details (RFC 9457) of an error body, keeping only the members of the
 * expected type.
 *
 * @param body Error body as the client parsed it: JSON, text or nothing.
 * @returns The problem details, or `undefined` when the body holds none.
 * @example parseProblemDetails({ title: 'Post not found', status: 404 })
 * // { title: 'Post not found', status: 404 }
 */
export function parseProblemDetails(body: unknown): ProblemDetails | undefined {
  if (!isRecord(body)) {
    return undefined;
  }
  const problem: ProblemDetails = {};
  PROBLEM_TEXT_MEMBERS.forEach((member) => {
    const value = body[member];
    if (typeof value === 'string') {
      problem[member] = value;
    }
  });
  if (Number.isInteger(body.status)) {
    problem.status = body.status as number;
  }
  const issues = parseProblemIssues(body.errors);
  if (issues) {
    problem.errors = issues;
  }
  const hasProblemMembers = Object.keys(problem).length > 0;
  return hasProblemMembers ? problem : undefined;
}

/**
 * Reads the `Retry-After` header of a response in seconds. The date form, which the API never
 * sends, is not read.
 *
 * @param header Value of the header, or `null` when the response has none.
 * @returns The seconds to wait, or `undefined` when the header is missing or not a number.
 * @example parseRetryAfter('720') // 720
 */
export function parseRetryAfter(header: string | null): number | undefined {
  const value = header?.trim() ?? '';
  if (!RETRY_AFTER_SECONDS.test(value)) {
    return undefined;
  }
  return Number(value);
}

/**
 * Gives the code of a problem of Fanal, the end of its `type`, which tells the app which message
 * to show.
 *
 * @param error Error answered by the API.
 * @returns The code, such as `email-taken`, or `undefined` for another kind of problem.
 * @example getProblemCode(error) // "too-many-attempts"
 */
export function getProblemCode(error: ApiError): string | undefined {
  const type = error.problem?.type ?? '';
  if (!type.startsWith(PROBLEM_TYPE_BASE)) {
    return undefined;
  }
  const code = type.slice(PROBLEM_TYPE_BASE.length);
  return code === '' ? undefined : code;
}

/**
 * Gives the sentence of the API that refuses an action to the shared account of the demo. It is in
 * French and shows as it is, unlike the other problems, whose message the app picks by their code.
 *
 * @param error What a call to the API threw, of any kind.
 * @returns The sentence of a 403 `demo-account-locked`, or `undefined` for anything else, a refusal
 *   without a sentence included.
 */
export function getDemoLockMessage(error: unknown): string | undefined {
  const isDemoLock =
    error instanceof ApiError && getProblemCode(error) === DEMO_ACCOUNT_LOCKED_PROBLEM;
  if (!isDemoLock) {
    return undefined;
  }
  const sentence = error.problem?.detail?.trim() ?? '';
  return sentence === '' ? undefined : sentence;
}
