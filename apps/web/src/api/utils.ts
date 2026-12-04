import { ApiError } from './ApiError';
import {
  REFUSAL_STATUSES,
  CLIENT_ERROR_MIN_STATUS,
  DEFAULT_API_URL,
  MAX_HTTP_STATUS,
  MAX_READ_RETRIES,
  RETRY_AFTER_HEADER,
  SERVER_ERROR_MIN_STATUS,
  TRAILING_SLASHES,
} from './constants';
import { parseProblemDetails, parseRetryAfter } from './problems';
import type { ApiResult } from './types';

/**
 * Gives the base address of the API: the configured one, or the local API without it.
 *
 * @param configuredUrl Value of `VITE_API_URL`, possibly missing or blank.
 * @returns The address without its trailing slashes.
 * @example getApiBaseUrl('https://api.fanal.issoufi.fr/') // "https://api.fanal.issoufi.fr"
 */
export function getApiBaseUrl(configuredUrl: unknown): string {
  const hasConfiguredUrl = typeof configuredUrl === 'string' && configuredUrl.trim() !== '';
  const url = hasConfiguredUrl ? configuredUrl.trim() : DEFAULT_API_URL;
  return url.replace(TRAILING_SLASHES, '');
}

/**
 * Throws the error of a failed API call, and lets a successful one pass, for the routes that
 * answer without a body, such as a 202 or a 204. The error keeps the problem details of the body
 * and, after a 429, the seconds of `Retry-After`.
 *
 * @param result What the API client resolved to.
 * @throws {ApiError} When the response is outside the 2xx statuses.
 * @example ensureApiSuccess(await authClient.POST('/auth/password-reset', { body }));
 */
export function ensureApiSuccess(result: ApiResult<unknown>): void {
  const { error, response } = result;
  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      problem: parseProblemDetails(error),
      retryAfterSeconds: parseRetryAfter(response.headers.get(RETRY_AFTER_HEADER)),
    });
  }
}

/**
 * Reads the body of a successful API call, or throws the error of a failed one, so that the
 * data layer sees every failure as an error. The error keeps the problem details of the body
 * and, after a 429, the seconds of `Retry-After`.
 *
 * @param result What the API client resolved to.
 * @returns The body of the success.
 * @throws {ApiError} When the response is outside the 2xx statuses, or a success has no body.
 * @example const health = readApiData(await apiClient.GET('/health'));
 */
export function readApiData<Data>(result: ApiResult<Data>): Data {
  ensureApiSuccess(result);
  const { data, response } = result;
  if (data === undefined) {
    throw new ApiError({ status: response.status });
  }
  return data;
}

/** Parameters of {@link isApiErrorWithin}. */
interface IsApiErrorWithinParams {
  /** Error to check, of any kind. */
  error: unknown;
  /** Lowest status of the range. */
  min: number;
  /** Highest status of the range. */
  max: number;
}

/**
 * Tells whether an error is a response of the API with a status between two bounds.
 *
 * @param params The error and the bounds.
 * @returns Whether the API answered with a status in the bounds.
 */
function isApiErrorWithin({ error, min, max }: IsApiErrorWithinParams): boolean {
  const isApiResponse = error instanceof ApiError;
  return isApiResponse && error.status >= min && error.status <= max;
}

/**
 * Tells whether an error is a server error of the API (5xx), the kind that opens the server
 * error page.
 *
 * @param error Error to check, of any kind.
 * @returns Whether the API answered with a 5xx status.
 */
export function isServerError(error: unknown): error is ApiError {
  return isApiErrorWithin({ error, min: SERVER_ERROR_MIN_STATUS, max: MAX_HTTP_STATUS });
}

/**
 * Tells whether the API refused a change for the state of a resource (409 or 422), such as a post
 * that already went out, so that trying again as it is would not help.
 *
 * @param error Error of a request.
 * @returns Whether it is such a refusal.
 */
export function isRefusalError(error: unknown): error is ApiError {
  return error instanceof ApiError && REFUSAL_STATUSES.includes(error.status);
}

/**
 * Tells whether an error is a client error of the API (4xx), such as a missing post or a
 * refused access, which the same request would meet again.
 *
 * @param error Error to check, of any kind.
 * @returns Whether the API answered with a 4xx status.
 */
export function isClientError(error: unknown): error is ApiError {
  return isApiErrorWithin({
    error,
    min: CLIENT_ERROR_MIN_STATUS,
    max: SERVER_ERROR_MIN_STATUS - 1,
  });
}

/** Parameters of {@link shouldRetryRead}. */
export interface ShouldRetryReadParams {
  /** Failures of the read so far, 0 after the first one. */
  failureCount: number;
  /** Error of the last failure. */
  error: unknown;
}

/**
 * Decides whether a failed read is tried again: a server or network error may pass, up to
 * {@link MAX_READ_RETRIES} new tries; a client error would fail again.
 *
 * @param params The failures so far and the last error.
 * @returns Whether to try the read again.
 */
export function shouldRetryRead({ failureCount, error }: ShouldRetryReadParams): boolean {
  if (isClientError(error)) {
    return false;
  }
  return failureCount < MAX_READ_RETRIES;
}

/** Parameters of {@link shouldShowServerErrorPage}. */
export interface ShouldShowServerErrorPageParams {
  /** Error the read ended on. */
  error: unknown;
  /** Whether the read still has data from an earlier success, which the page can keep showing. */
  hasData: boolean;
}

/**
 * Decides whether a failed read opens the server error page: only a server error (5xx), and only
 * when the page has nothing to show. A refresh that fails keeps the page and its earlier data.
 *
 * @param params The error and whether earlier data is there.
 * @returns Whether to throw the error to the error boundary of the app.
 */
export function shouldShowServerErrorPage({
  error,
  hasData,
}: ShouldShowServerErrorPageParams): boolean {
  return isServerError(error) && !hasData;
}
