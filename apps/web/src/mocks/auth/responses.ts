import { HttpResponse } from 'msw/http';

import { PROBLEM_TYPE_BASE } from '../../api/constants';
import type { ProblemIssue } from '../../api/types';
import { type MOCK_PROBLEMS, PROBLEM_MEDIA_TYPE } from './constants';

// Answers of the mocks of the API, shared by the mocks of the `/auth` and `/me` routes.

/** Problem that a mock answers, from {@link MOCK_PROBLEMS}. */
export type MockProblem = (typeof MOCK_PROBLEMS)[keyof typeof MOCK_PROBLEMS];

/** Parameters of {@link problemResponse}. */
export interface ProblemResponseParams {
  /** Problem to answer. */
  problem: MockProblem;
  /** Refused values, for a 422. */
  errors?: ProblemIssue[];
}

/**
 * Answers a problem as the API does (RFC 9457).
 *
 * @param params The problem and, for a 422, the refused values.
 * @returns The response.
 */
export function problemResponse({ problem, errors }: ProblemResponseParams) {
  const { status, code, title } = problem;
  return HttpResponse.json(
    { type: `${PROBLEM_TYPE_BASE}${code}`, title, status, ...(errors && { errors }) },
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
