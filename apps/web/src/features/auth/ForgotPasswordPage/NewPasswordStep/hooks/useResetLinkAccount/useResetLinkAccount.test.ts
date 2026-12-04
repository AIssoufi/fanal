import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { requestPasswordReset } from '../../../../../../api/auth';
import { DEMO_ACCOUNT } from '../../../../../../mocks/auth/constants';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { useResetLinkAccount } from './useResetLinkAccount';

describe('useResetLinkAccount', () => {
  it('gives the address of the account of a link', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });

    const { result } = renderHook(() => useResetLinkAccount({ token: 'mock-reset-1' }), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current).toEqual({ email: undefined, isInvalid: false });
    await waitFor(() => {
      expect(result.current.email).toBe('camille@maisonlumen.fr');
    });
    expect(result.current.isInvalid).toBe(false);
  });

  it('tells a link that no longer works', async () => {
    const { result } = renderHook(() => useResetLinkAccount({ token: 'mock-reset-9' }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isInvalid).toBe(true);
    });
    expect(result.current.email).toBeUndefined();
  });

  it('tells a link without a token is invalid, from the 422 of the API', async () => {
    const { result } = renderHook(() => useResetLinkAccount(), { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(result.current.isInvalid).toBe(true);
    });
  });

  it('leaves the address unknown when the network is lost', async () => {
    server.use(http.post(apiUrl('/auth/password-reset/check'), () => HttpResponse.error()));
    const queryClient = createTestQueryClient();

    const { result } = renderHook(() => useResetLinkAccount({ token: 'mock-reset-1' }), {
      wrapper: createQueryWrapper(queryClient),
    });

    await waitFor(() => {
      expect(queryClient.getQueryState(['password-reset-link', 'mock-reset-1'])?.status).toBe(
        'error',
      );
    });
    expect(result.current).toEqual({ email: undefined, isInvalid: false });
  });

  it('reads a link once while it is shown', async () => {
    await requestPasswordReset({ email: DEMO_ACCOUNT.email });
    let checks = 0;
    server.use(
      http.post(apiUrl('/auth/password-reset/check'), () => {
        checks += 1;
        return undefined;
      }),
    );
    const wrapper = createQueryWrapper();
    const first = renderHook(() => useResetLinkAccount({ token: 'mock-reset-1' }), { wrapper });
    await waitFor(() => {
      expect(first.result.current.email).toBe('camille@maisonlumen.fr');
    });

    const second = renderHook(() => useResetLinkAccount({ token: 'mock-reset-1' }), { wrapper });

    expect(second.result.current.email).toBe('camille@maisonlumen.fr');
    expect(checks).toBe(1);
  });
});
