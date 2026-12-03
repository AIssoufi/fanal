import type { ProblemDetails } from './types';

/** Parameters of {@link ApiError}. */
export interface ApiErrorParams {
  /** HTTP status of the response, such as 404 or 503. */
  status: number;
  /** Problem details of the body, when the API sent them. */
  problem?: ProblemDetails;
  /** Seconds to wait before trying again, from the `Retry-After` header of a 429. */
  retryAfterSeconds?: number;
}

/**
 * Error answered by the API: a response outside the 2xx statuses, with the problem details of
 * its body when there are some. A request that never reached the API throws a `TypeError`
 * instead.
 */
export class ApiError extends Error {
  /** HTTP status of the response. */
  readonly status: number;

  /** Problem details of the body, when the API sent them. */
  readonly problem: ProblemDetails | undefined;

  /** Seconds to wait before trying again, when the response told them. */
  readonly retryAfterSeconds: number | undefined;

  /**
   * Builds the error of a response.
   *
   * @param params The status, the problem details and the wait of the response.
   */
  constructor({ status, problem, retryAfterSeconds }: ApiErrorParams) {
    super(problem?.title ?? `API error ${String(status)}`);
    this.name = 'ApiError';
    this.status = status;
    this.problem = problem;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}
