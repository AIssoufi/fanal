import { getApiBaseUrl } from './utils';

/**
 * Base address of the API, from `VITE_API_URL` or the local API. Both clients of the API use it:
 * the one of the app's data and the one of the `/auth` routes.
 */
export const API_BASE_URL = getApiBaseUrl(import.meta.env.VITE_API_URL);
