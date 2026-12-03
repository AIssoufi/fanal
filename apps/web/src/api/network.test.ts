import { onlineManager } from '@tanstack/react-query';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { createTestQueryClient } from '../test/query';
import { applyBrowserNetworkState, readIsOnline, reconnectIfApiAnswers } from './network';

/** Takes the network away from the browser and from the data layer. */
function goOffline(): void {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  onlineManager.setOnline(false);
}

describe('readIsOnline', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    [true, true],
    [false, false],
  ])('reads %j from the browser as %j', (reported, expected) => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(reported);

    expect(readIsOnline()).toBe(expected);
  });

  it.each([undefined, null, 'false', 0])('takes the unclear value %j as online', (value) => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(value as unknown as boolean);

    expect(readIsOnline()).toBe(true);
  });
});

describe('applyBrowserNetworkState', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('puts the data layer offline when the browser has no network', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    applyBrowserNetworkState();

    expect(onlineManager.isOnline()).toBe(false);
  });

  it('puts the data layer back online when the browser has a network', () => {
    onlineManager.setOnline(false);

    applyBrowserNetworkState();

    expect(onlineManager.isOnline()).toBe(true);
  });
});

describe('reconnectIfApiAnswers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('puts the app back online when the API answers, though the browser says offline', async () => {
    goOffline();

    await expect(reconnectIfApiAnswers(createTestQueryClient())).resolves.toBe(true);

    expect(onlineManager.isOnline()).toBe(true);
  });

  it('puts the app back online when the API answers with an error', async () => {
    goOffline();
    server.use(http.get(apiUrl('/health'), () => new HttpResponse(null, { status: 503 })));

    await expect(reconnectIfApiAnswers(createTestQueryClient())).resolves.toBe(true);

    expect(onlineManager.isOnline()).toBe(true);
  });

  it('keeps the app offline when the request cannot reach the API', async () => {
    goOffline();
    server.use(http.get(apiUrl('/health'), () => HttpResponse.error()));

    await expect(reconnectIfApiAnswers(createTestQueryClient())).resolves.toBe(false);

    expect(onlineManager.isOnline()).toBe(false);
  });

  it('asks the API once, without trying again', async () => {
    goOffline();
    const healthCheck = vi.fn(() => HttpResponse.error());
    server.use(http.get(apiUrl('/health'), healthCheck));

    await reconnectIfApiAnswers(createTestQueryClient());

    expect(healthCheck).toHaveBeenCalledTimes(1);
  });
});
