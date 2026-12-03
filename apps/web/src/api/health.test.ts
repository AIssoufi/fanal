import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { ApiError } from './ApiError';
import { API_BASE_URL } from './baseUrl';
import { HEALTH_QUERY_KEY } from './constants';
import { fetchHealth, healthQueryOptions, logApiHealth } from './health';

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

describe('logApiHealth', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes the address and the health of the API', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => undefined);

    await logApiHealth();

    expect(info).toHaveBeenCalledExactlyOnceWith(`Fanal API ${API_BASE_URL}: ok`);
  });

  it('warns when the API answers with an error', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/health'), () => new HttpResponse(null, { status: 503 })));

    await expect(logApiHealth()).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      `Fanal API ${API_BASE_URL} does not answer`,
      expect.any(ApiError),
    );
  });

  it('warns when the request cannot reach the API', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/health'), () => HttpResponse.error()));

    await expect(logApiHealth()).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledExactlyOnceWith(
      `Fanal API ${API_BASE_URL} does not answer`,
      expect.any(TypeError),
    );
  });

  it('warns when the API answers something that is not JSON', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    server.use(http.get(apiUrl('/health'), () => new HttpResponse('<html>', { status: 200 })));

    await expect(logApiHealth()).resolves.toBeUndefined();

    expect(warn).toHaveBeenCalledOnce();
  });
});

describe('healthQueryOptions', () => {
  it('caches the health under its own key', () => {
    expect(healthQueryOptions.queryKey).toEqual(HEALTH_QUERY_KEY);
  });
});
