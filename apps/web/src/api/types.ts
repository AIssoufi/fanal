import type { components } from './schema';

/** Body of the health check of the API. */
export type HealthResponse = components['schemas']['HealthResponse'];

/**
 * Body of an API error in the problem details format (RFC 9457). Every member is optional: the
 * API may send some of them, or another body.
 */
export interface ProblemDetails {
  /** Address that identifies the kind of problem. */
  type?: string;
  /** Short summary of the kind of problem, such as "Post not found". */
  title?: string;
  /** HTTP status of the response. */
  status?: number;
  /** Explanation of this occurrence of the problem. */
  detail?: string;
  /** Address of this occurrence of the problem. */
  instance?: string;
}

/**
 * What a call of the API client resolves to: the body of a success, or the body of an error
 * along with the response.
 */
export type ApiResult<Data> =
  | { data: Data; error?: never; response: Response }
  | { data?: never; error?: unknown; response: Response };
