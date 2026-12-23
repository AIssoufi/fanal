import { HttpResponse } from 'msw/http';

import { PROBLEM_TYPE_BASE } from '../../api/constants';
import type { ProblemIssue } from '../../api/types';
import { PROBLEM_MEDIA_TYPE } from './constants';

// Answers of the mocks of the API, shared by the mocks of the `/auth`, `/me` and `/posts` routes.

/** Problem that a mock answers, such as one of the `MOCK_PROBLEMS` of the constants. */
export interface MockProblem {
  /** HTTP status of the answer. */
  readonly status: number;
  /** Code of the problem, the end of its `type`, such as `post-not-found`. */
  readonly code: string;
  /** Title of the problem, as the API writes it. */
  readonly title: string;
}

/** Parameters of {@link problemResponse}. */
export interface ProblemResponseParams {
  /** Problem to answer. */
  problem: MockProblem;
  /** Sentence of this refusal, which the app shows as it is. None by default. */
  detail?: string;
  /** Refused values, for a 422. */
  errors?: ProblemIssue[];
}

/**
 * Answers a problem as the API does (RFC 9457).
 *
 * @param params The problem, its sentence if it has one and, for a 422, the refused values.
 * @returns The response.
 */
export function problemResponse({ problem, detail, errors }: ProblemResponseParams) {
  const { status, code, title } = problem;
  return HttpResponse.json(
    {
      type: `${PROBLEM_TYPE_BASE}${code}`,
      title,
      status,
      ...(detail !== undefined && { detail }),
      ...(errors && { errors }),
    },
    { status, headers: { 'Content-Type': PROBLEM_MEDIA_TYPE } },
  );
}

/**
 * Reads the JSON body of a request, or nothing when it is not JSON.
 *
 * @param request Request received by a mock.
 * @returns The parsed body, or `undefined`.
 */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return undefined;
  }
}
