import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { server } from '../mocks/server';
import { apiUrl } from '../mocks/utils';
import { openTestSession } from '../test/session';
import {
  accountsQueryOptions,
  connectAccount,
  disconnectAccount,
  listAccounts,
  updateAccount,
} from './accounts';

describe('listAccounts', () => {
  it('reads the accounts of the workspace', async () => {
    openTestSession();

    const { items } = await listAccounts();

    expect(items).toHaveLength(5);
    expect(items[0]).toMatchObject({
      network: 'facebook',
      status: 'connected',
      published_this_month: 12,
      scheduled: 6,
    });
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

describe('connectAccount', () => {
  it('sends the network in the path, and answers the address of its authorization page', async () => {
    openTestSession();
    const networks: unknown[] = [];
    const url = 'https://api.fanal.issoufi.fr/simulator/x/authorize?state=abc';
    server.use(
      http.post(apiUrl('/accounts/connect/{network}'), ({ params }) => {
        networks.push(params.network);
        return HttpResponse.json({ authorize_url: url });
      }),
    );

    await expect(connectAccount('x')).resolves.toEqual({ authorize_url: url });
    expect(networks).toEqual(['x']);
  });

  it('throws the refusal of the API', async () => {
    openTestSession();
    server.use(
      http.post(apiUrl('/accounts/connect/{network}'), () =>
        HttpResponse.json({}, { status: 403 }),
      ),
    );

    await expect(connectAccount('facebook')).rejects.toMatchObject({ status: 403 });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.post(apiUrl('/accounts/connect/{network}'), () => HttpResponse.error()));

    await expect(connectAccount('facebook')).rejects.toBeInstanceOf(TypeError);
  });
});

describe('updateAccount', () => {
  it('sends the changes to the account of the path, and answers the account', async () => {
    openTestSession();
    const requests: { accountId: unknown; body: unknown }[] = [];
    server.use(
      http.patch(apiUrl('/accounts/{account_id}'), async ({ request, params }) => {
        requests.push({ accountId: params.account_id, body: await request.json() });
        return HttpResponse.json({ id: params.account_id, display_name: 'Lumen Pro' });
      }),
    );

    await expect(
      updateAccount({ accountId: 'abc', changes: { display_name: 'Lumen Pro', slots: [] } }),
    ).resolves.toEqual({ id: 'abc', display_name: 'Lumen Pro' });
    expect(requests).toEqual([
      { accountId: 'abc', body: { display_name: 'Lumen Pro', slots: [] } },
    ]);
  });

  it('throws the problem of the API', async () => {
    openTestSession();
    server.use(
      http.patch(apiUrl('/accounts/{account_id}'), () => HttpResponse.json({}, { status: 403 })),
    );

    await expect(updateAccount({ accountId: 'abc', changes: {} })).rejects.toMatchObject({
      status: 403,
    });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.patch(apiUrl('/accounts/{account_id}'), () => HttpResponse.error()));

    await expect(updateAccount({ accountId: 'abc', changes: {} })).rejects.toBeInstanceOf(
      TypeError,
    );
  });
});

describe('disconnectAccount', () => {
  it('sends the account of the path, and answers nothing', async () => {
    openTestSession();
    const accountIds: unknown[] = [];
    server.use(
      http.delete(apiUrl('/accounts/{account_id}'), ({ params }) => {
        accountIds.push(params.account_id);
        return new HttpResponse(null, { status: 204 });
      }),
    );

    await expect(disconnectAccount('abc')).resolves.toBeUndefined();
    expect(accountIds).toEqual(['abc']);
  });

  it.each([403, 404, 503])('throws the problem %i of the API', async (status) => {
    openTestSession();
    server.use(
      http.delete(apiUrl('/accounts/{account_id}'), () => HttpResponse.json({}, { status })),
    );

    await expect(disconnectAccount('abc')).rejects.toMatchObject({ status });
  });

  it('throws a TypeError when the API cannot be reached', async () => {
    openTestSession();
    server.use(http.delete(apiUrl('/accounts/{account_id}'), () => HttpResponse.error()));

    await expect(disconnectAccount('abc')).rejects.toBeInstanceOf(TypeError);
  });
});
