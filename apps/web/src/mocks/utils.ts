import { API_BASE_URL } from '../api/baseUrl';
import type { paths } from '../api/schema';
import { API_MOCKS_OFF, OPENAPI_PATH_PARAMETER } from './constants';

/**
 * Gives the address that a mock of the API answers, from a route of the OpenAPI document: its
 * path parameters become the ones of MSW, so a route that the API drops breaks the build.
 *
 * @param route Route of the API, such as "/health" or "/posts/{postId}".
 * @returns The full address, such as "http://localhost:8000/posts/:postId".
 */
export function apiUrl(route: keyof paths): string {
  return `${API_BASE_URL}${route.replace(OPENAPI_PATH_PARAMETER, ':$1')}`;
}

/**
 * Tells whether the mocks of the API run in development: always, unless `VITE_API_MOCKS` is
 * `off`, to call the real API.
 *
 * @param apiMocksSetting Value of `VITE_API_MOCKS`, possibly missing.
 * @returns Whether to start the mocks.
 */
export function areApiMocksOn(apiMocksSetting: unknown): boolean {
  const isTurnedOff =
    typeof apiMocksSetting === 'string' && apiMocksSetting.trim().toLowerCase() === API_MOCKS_OFF;
  return !isTurnedOff;
}

/**
 * Tells whether a request that no mock answers was going to the API, the only kind worth a
 * warning in development: the pages, scripts and styles of the dev server go their way silently.
 *
 * @param frameData Data of the network frame that MSW could not answer, of any shape.
 * @returns Whether it is a request to the API.
 */
export function isApiRequestFrame(frameData: unknown): boolean {
  const hasRequest = typeof frameData === 'object' && frameData !== null && 'request' in frameData;
  if (!hasRequest) {
    return false;
  }
  const { request } = frameData;
  return request instanceof Request && request.url.startsWith(`${API_BASE_URL}/`);
}

/**
 * Tells whether a value is a plain object, such as the JSON body of a request.
 *
 * @param value Any value.
 * @returns Whether it is an object that is not an array.
 */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
