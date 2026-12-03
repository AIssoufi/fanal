import createClient from 'openapi-fetch';

import { API_BASE_URL } from './baseUrl';
import type { paths } from './schema';
import { authorizedFetch } from './session/authorizedFetch';

/**
 * Client of the Fanal API, typed by the routes of its OpenAPI document (`pnpm api:types`): a
 * route, a parameter or a body that the API no longer has breaks the build. Every call of the
 * app goes through it, inside the query functions of the data layer; read the result with
 * `readApiData`.
 *
 * Each request carries the access token of the session, which it renews silently when it expires
 * soon or when the API answers 401 (`authorizedFetch`). It calls `fetch` when each request leaves,
 * rather than keeping the one there at start, so that the mocks of the API (MSW) see every request.
 * The `/auth` routes go through `authClient` instead.
 */
export const apiClient = createClient<paths>({
  baseUrl: API_BASE_URL,
  fetch: (request) => authorizedFetch(request),
});
