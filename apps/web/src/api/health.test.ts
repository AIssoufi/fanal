import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { ApiError } from './ApiError';
import { HEALTH_QUERY_KEY } from './constants';
import { fetchHealth, healthQueryOptions } from './health';

describe('fetchHealth', () => {
  it('reads the health of the API', async () => {
    await expect(fetchHealth()).resolves.toEqual({ status: 'ok' });
  });

  it('throws the problem details of an error answer', async () => {
    server.use(
      http.get(apiUrl('/health'), () =>
        HttpResponse.json({ title: 'Service Unavailable', status: 503 }, { status: 503 }),
      ),
    );

    const error: unknown = await fetchHealth().catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 503, problem: { title: 'Service Unavailable' } });
  });

  it('throws a TypeError when the request cannot reach the API', async () => {
    server.use(http.get(apiUrl('/health'), () => HttpResponse.error()));

    await expect(fetchHealth()).rejects.toBeInstanceOf(TypeError);
  });

  it('stops when its signal aborts', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(fetchHealth({ signal: controller.signal })).rejects.toThrow();
  });
});

describe('healthQueryOptions', () => {
  it('caches the health under its own key', () => {
    expect(healthQueryOptions.queryKey).toEqual(HEALTH_QUERY_KEY);
  });
});
