import createClient from 'openapi-fetch';

import { API_BASE_URL } from './baseUrl';
import type { paths } from './schema';

/**
 * Client of the `/auth` routes of the API, typed like the main client but apart from it: it
 * sends and receives the cookie of the refresh token (`credentials: 'include'`, since the API sits
 * on another origin), and never the access token nor a renewal. Only the calls of `auth.ts` use
 * it.
 *
 * Like the main client, it calls `fetch` when each request leaves, so that MSW sees it.
 */
export const authClient = createClient<paths>({
  baseUrl: API_BASE_URL,
  credentials: 'include',
  fetch: (request) => fetch(request),
});
