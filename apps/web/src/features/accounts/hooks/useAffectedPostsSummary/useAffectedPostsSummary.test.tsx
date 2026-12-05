import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AccountResponse } from '../../../../api/types';
import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createQueryWrapper } from '../../../../test/query';
import { openTestSession } from '../../../../test/session';
import { useAffectedPostsSummary } from './useAffectedPostsSummary';

/** Time of the seed of the demo, 3 December 2026 at 08:00 in Paris. */
const NOW = new Date('2026-12-03T07:00:00Z');

/** Sentence of the Reconnect mockup, for the TikTok account of the mocks. */
const MOCKUP_SENTENCE =
  '2 brouillons prévus sur ce compte, le 17 et le 31 décembre, ne pourront pas être publiés si la connexion expire.';

/**
 * Returns the account of a network in the mocks.
 *
 * @param network Network of the account.
 * @returns The account.
 */
function accountOf(network: AccountResponse['network']): AccountResponse {
  const account = MOCK_ACCOUNTS.find((item) => item.network === network);
  if (!account) {
    throw new Error(`The mocks have no ${network} account.`);
  }
  return account;
}

describe('useAffectedPostsSummary', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: NOW });
    openTestSession();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('tells the drafts of the Reconnect mockup, after the end of the token', async () => {
    const { result } = renderHook(() => useAffectedPostsSummary({ account: accountOf('tiktok') }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current).toBe(MOCKUP_SENTENCE);
    });
  });

  it('keeps every post still to go out once the account expired', async () => {
    const account = { ...accountOf('tiktok'), status: 'expired' as const };

    const { result } = renderHook(() => useAffectedPostsSummary({ account }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current).toBe(
        '3 publications prévues sur ce compte, le 3, le 17 et le 31 décembre, ne pourront pas être publiées tant que le compte n’est pas reconnecté.',
      );
    });
  });

  it('tells nothing for an account without posts after its end', async () => {
    const account = { ...accountOf('tiktok'), expires_at: '2027-01-15T07:00:00Z' };
    const requests: string[] = [];
    server.events.on('request:start', ({ request }) => {
      requests.push(request.url);
    });

    const { result } = renderHook(() => useAffectedPostsSummary({ account }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(requests.some((url) => url.includes('/posts'))).toBe(true);
    });
    expect(result.current).toBeUndefined();
    server.events.removeAllListeners();
  });

  it('reads nothing when it is not enabled, or without an account', () => {
    const requests: string[] = [];
    server.events.on('request:start', ({ request }) => {
      requests.push(request.url);
    });

    const disabled = renderHook(
      () => useAffectedPostsSummary({ account: accountOf('tiktok'), enabled: false }),
      { wrapper: createQueryWrapper() },
    );
    const missing = renderHook(() => useAffectedPostsSummary({}), {
      wrapper: createQueryWrapper(),
    });

    expect(disabled.result.current).toBeUndefined();
    expect(missing.result.current).toBeUndefined();
    expect(requests).toEqual([]);
    server.events.removeAllListeners();
  });

  it('tells nothing when the posts cannot be read', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let isAsked = false;
    server.use(
      http.get(apiUrl('/posts'), () => {
        isAsked = true;
        return HttpResponse.error();
      }),
    );

    const { result } = renderHook(() => useAffectedPostsSummary({ account: accountOf('tiktok') }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(isAsked).toBe(true);
    });
    expect(result.current).toBeUndefined();
  });
});
