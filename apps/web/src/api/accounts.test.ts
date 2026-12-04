import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession } from '../test/session';
import { accountsQueryOptions, listAccounts } from './accounts';

describe('listAccounts', () => {
  it('reads the accounts of the workspace', async () => {
    openTestSession();

    const { items } = await listAccounts();

    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({ network: 'facebook', status: 'connected' });
  });

  it('throws the server error of the API', async () => {
    openTestSession();
    server.use(http.get(apiUrl('/accounts'), () => HttpResponse.json({}, { status: 503 })));

    await expect(listAccounts()).rejects.toMatchObject({ status: 503 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.get(apiUrl('/accounts'), () => HttpResponse.error()));

    await expect(listAccounts()).rejects.toBeInstanceOf(TypeError);
  });
});

describe('accountsQueryOptions', () => {
  it('caches the accounts under one key', () => {
    expect(accountsQueryOptions().queryKey).toEqual(['accounts']);
  });
});
