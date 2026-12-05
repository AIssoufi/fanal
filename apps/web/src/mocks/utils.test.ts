import { describe, expect, it } from 'vitest';

import { API_BASE_URL } from '../api/baseUrl';
import type { paths } from '../api/schema';
import { apiUrl, areApiMocksOn, isApiRequestFrame, isRecord } from './utils';

describe('apiUrl', () => {
  it('joins a route of the API to its base address', () => {
    expect(apiUrl('/health')).toBe(`${API_BASE_URL}/health`);
  });

  it('writes the path parameters as MSW reads them', () => {
    // Routes with parameters come with later tickets: this one only plays their shape.
    const route = '/posts/{postId}/thread/{itemId}' as keyof paths;

    expect(apiUrl(route)).toBe(`${API_BASE_URL}/posts/:postId/thread/:itemId`);
  });
});

describe('areApiMocksOn', () => {
  it.each(['off', 'OFF', ' off '])('is off for %j', (setting) => {
    expect(areApiMocksOn(setting)).toBe(false);
  });

  it.each([undefined, null, '', 'on', 'true', 'false', 0, false])('is on for %j', (setting) => {
    expect(areApiMocksOn(setting)).toBe(true);
  });
});

describe('isApiRequestFrame', () => {
  it('is true for a request to the API', () => {
    const frameData = { requestId: '1', request: new Request(`${API_BASE_URL}/posts`) };

    expect(isApiRequestFrame(frameData)).toBe(true);
  });

  it.each([
    'http://localhost:5173/brouillons',
    'http://localhost:5173/src/main.tsx',
    'http://localhost:8001/posts',
  ])('is false for a request to %s', (url) => {
    expect(isApiRequestFrame({ request: new Request(url) })).toBe(false);
  });

  it.each([
    undefined,
    null,
    'request',
    {},
    { request: `${API_BASE_URL}/posts` },
    { connection: {} },
  ])('is false for the frame data %j', (frameData) => {
    expect(isApiRequestFrame(frameData)).toBe(false);
  });
});

describe('isRecord', () => {
  it.each([[{}], [{ comment: 'Parfait.' }], [Object.create(null) as object]])(
    'keeps the plain object %j',
    (value) => {
      expect(isRecord(value)).toBe(true);
    },
  );

  it.each([[null], [undefined], [[]], [['Parfait']], ['Parfait'], [3], [true]])(
    'refuses %j',
    (value) => {
      expect(isRecord(value)).toBe(false);
    },
  );
});
