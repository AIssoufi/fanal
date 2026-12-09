import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { MOCK_GOOGLE_SIGN_UP } from '../../../../../mocks/auth/constants';
import { mockAuthState } from '../../../../../mocks/auth/state';
import { server } from '../../../../../mocks/server';
import { apiUrl } from '../../../../../mocks/utils';
import { createQueryWrapper } from '../../../../../test/query';
import { useGoogleSignUpAddress } from './useGoogleSignUpAddress';

/** Route that reads the address of Google. */
const ROUTE = apiUrl('/auth/google/signup');

/**
 * Renders the hook with a data layer of its own.
 *
 * @returns The result of the hook.
 */
function renderAddress() {
  return renderHook(() => useGoogleSignUpAddress(), { wrapper: createQueryWrapper() });
}

describe('useGoogleSignUpAddress', () => {
  it('knows nothing while the address is read', () => {
    const { result } = renderAddress();

    expect(result.current).toEqual({ account: undefined, isExpired: false, isUnreachable: false });
  });

  it('gives the address and the name of Google', async () => {
    const { result } = renderAddress();

    await waitFor(() => {
      expect(result.current.account).toEqual(MOCK_GOOGLE_SIGN_UP);
    });
    expect(result.current.isExpired).toBe(false);
    expect(result.current.isUnreachable).toBe(false);
  });

  it('gives an address without a name', async () => {
    mockAuthState.googleSignUp = { email: 'sans.nom@gmail.com', name: null };
    const { result } = renderAddress();

    await waitFor(() => {
      expect(result.current.account).toEqual({ email: 'sans.nom@gmail.com', name: null });
    });
  });

  it('tells an expired sign-up', async () => {
    mockAuthState.googleSignUp = undefined;
    const { result } = renderAddress();

    await waitFor(() => {
      expect(result.current.isExpired).toBe(true);
    });
    expect(result.current.account).toBeUndefined();
    expect(result.current.isUnreachable).toBe(false);
  });

  it('tells an API out of reach', async () => {
    server.use(http.get(ROUTE, () => HttpResponse.error()));
    const { result } = renderAddress();

    await waitFor(() => {
      expect(result.current.isUnreachable).toBe(true);
    });
    expect(result.current.isExpired).toBe(false);
    expect(result.current.account).toBeUndefined();
  });

  it('takes a 401 of another kind as an API out of reach, not as an expired sign-up', async () => {
    server.use(
      http.get(ROUTE, () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/invalid-session', status: 401 },
          { status: 401 },
        ),
      ),
    );
    const { result } = renderAddress();

    await waitFor(() => {
      expect(result.current.isUnreachable).toBe(true);
    });
    expect(result.current.isExpired).toBe(false);
  });
});
