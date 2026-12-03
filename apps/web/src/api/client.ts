import createClient from 'openapi-fetch';

import type { paths } from './schema';
import { getApiBaseUrl } from './utils';

/** Base address of the API, from `VITE_API_URL` or the local API. */
export const API_BASE_URL = getApiBaseUrl(import.meta.env.VITE_API_URL);

/**
 * Client of the Fanal API, typed by the routes of its OpenAPI document (`pnpm api:types`): a
 * route, a parameter or a body that the API no longer has breaks the build. Every call of the
 * app goes through it, inside the query functions of the data layer; read the result with
 * `readApiData`.
 *
 * It calls `fetch` when each request leaves, rather than keeping the one there at start, so
 * that the mocks of the API (MSW) see every request.
 */
export const apiClient = createClient<paths>({
  baseUrl: API_BASE_URL,
  fetch: (request) => fetch(request),
});
