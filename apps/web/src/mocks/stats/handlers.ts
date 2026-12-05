import { http, HttpResponse } from 'msw/http';

import { MOCK_PROBLEMS } from '../auth/constants';
import { problemResponse } from '../auth/responses';
import { mockAuthState } from '../auth/state';
import { findMockCaller } from '../profile/utils';
import { apiUrl } from '../utils';
import { MOCK_INVALID_STATS_REQUEST } from './constants';
import { buildMockStats, readMockStatsPeriod } from './utils';

/**
 * Mock of `GET /stats`, which answers the figures of the Stats mockup for any workspace, over a
 * period that ends on Wednesday 2 December 2026. A missing or unknown token answers 401, an
 * unknown period 422.
 */
export const statsHandlers = [
  http.get(apiUrl('/stats'), ({ request }) => {
    const caller = findMockCaller({ state: mockAuthState, request });
    if (!caller) {
      return problemResponse({ problem: MOCK_PROBLEMS.invalidAccessToken });
    }
    const period = readMockStatsPeriod(new URL(request.url).searchParams);
    if (period === undefined) {
      return problemResponse({ problem: MOCK_INVALID_STATS_REQUEST });
    }
    return HttpResponse.json(buildMockStats(period));
  }),
];
