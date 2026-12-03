import { onlineManager, type QueryClient, type QueryKey } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { ApiError } from './ApiError';
import { MAX_READ_RETRIES } from './constants';
import { healthQueryOptions } from './health';
import { createAppQueryClient } from './queryClient';

/** Key of a read whose failure is checked, of the type of any key. */
const ANY_READ_KEY: QueryKey = ['any-read'];

/**
 * Answers the health check with an error status, and counts the requests.
 *
 * @param status HTTP status of the answers.
 * @returns The handler, to read its calls.
 */
function answerHealthWith(status: number) {
  const healthCheck = vi.fn(() => new HttpResponse(null, { status }));
  server.use(http.get(apiUrl('/health'), healthCheck));
  return healthCheck;
}

/**
 * Reads the health through the client, and gives the error it ends on.
 *
 * @param queryClient Client that reads.
 * @returns The error of the read.
 */
async function readHealthError(queryClient: QueryClient): Promise<unknown> {
  return queryClient.query(healthQueryOptions).catch((error: unknown) => error);
}

describe('createAppQueryClient', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts offline when the browser has no network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    createAppQueryClient();

    expect(onlineManager.isOnline()).toBe(false);
  });

  it('tries a server error again twice, then gives up', async () => {
    const healthCheck = answerHealthWith(503);
    const queryClient = createAppQueryClient({ retryDelay: 0 });

    const error = await readHealthError(queryClient);

    expect(error).toMatchObject({ status: 503 });
    expect(healthCheck).toHaveBeenCalledTimes(MAX_READ_RETRIES + 1);
  });

  it('never tries a client error again', async () => {
    const healthCheck = answerHealthWith(404);
    const queryClient = createAppQueryClient({ retryDelay: 0 });

    const error = await readHealthError(queryClient);

    expect(error).toMatchObject({ status: 404 });
    expect(healthCheck).toHaveBeenCalledTimes(1);
  });

  it.each([
    [new ApiError({ status: 500 }), true],
    [new ApiError({ status: 404 }), false],
    [new TypeError('Failed to fetch'), false],
  ])('throws %s of a read to the error boundary: %j', (error, expected) => {
    const queryClient = createAppQueryClient();
    const { throwOnError } = queryClient.getDefaultOptions().queries ?? {};
    const query = queryClient.getQueryCache().build(queryClient, { queryKey: ANY_READ_KEY });

    expect(typeof throwOnError === 'function' && throwOnError(error, query)).toBe(expected);
  });

  it('keeps a page with earlier data when its refresh meets a server error', () => {
    const queryClient = createAppQueryClient();
    const { throwOnError } = queryClient.getDefaultOptions().queries ?? {};
    queryClient.setQueryData(ANY_READ_KEY, { status: 'ok' });
    const query = queryClient.getQueryCache().build(queryClient, { queryKey: ANY_READ_KEY });

    const throwsToBoundary =
      typeof throwOnError === 'function' && throwOnError(new ApiError({ status: 503 }), query);

    expect(throwsToBoundary).toBe(false);
  });

  it('never throws a failed change to the error boundary', () => {
    const queryClient = createAppQueryClient();

    expect(queryClient.getDefaultOptions().mutations?.throwOnError).toBeUndefined();
  });
});
