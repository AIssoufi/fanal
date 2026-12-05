import { http, HttpResponse } from 'msw/http';

import type { HealthResponse } from '../api/types';
import { accountHandlers } from './accounts/handlers';
import { authHandlers } from './auth/handlers';
import { hashtagHandlers } from './hashtags/handlers';
import { mentionHandlers } from './mentions/handlers';
import { mediaHandlers } from './media/handlers';
import { postHandlers } from './posts/handlers';
import { profileHandlers } from './profile/handlers';
import { reviewHandlers } from './reviews/handlers';
import { statsHandlers } from './stats/handlers';
import { teamHandlers } from './team/handlers';
import { apiUrl } from './utils';

/** Healthy answer of the API. */
const HEALTHY: HealthResponse = { status: 'ok' };

/**
 * Mocks of the API, shared by development and the tests: each answers a route of the OpenAPI
 * document as the API would, until the API serves it with real data. A test replaces one with
 * `server.use()` to play an error.
 */
export const handlers = [
  http.get(apiUrl('/health'), () => HttpResponse.json(HEALTHY)),
  ...authHandlers,
  ...profileHandlers,
  ...postHandlers,
  ...reviewHandlers,
  ...accountHandlers,
  ...hashtagHandlers,
  ...mentionHandlers,
  ...statsHandlers,
  ...mediaHandlers,
  ...teamHandlers,
];
