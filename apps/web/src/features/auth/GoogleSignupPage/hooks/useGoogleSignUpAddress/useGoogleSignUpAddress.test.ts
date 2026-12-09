import { act, renderHook, waitFor } from '@testing-library/react';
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

/**
 * Makes the next reads of the address wait until the test releases them with a response.
 *
 * @returns Releases the reads with the response that the test gives.
 */
function holdReads() {
  let release: (response: Response) => void = () => undefined;
  const response = new Promise<Response>((resolve) => {
    release = resolve;
  });
  server.use(http.get(ROUTE, () => response));
  return (answer: Response) => {
    release(answer);
  };
}

/**
 * Renders the hook on an API out of reach, and waits until it tells so.
 *
 * @returns The result of the hook.
 */
async function renderUnreachable() {
  server.use(http.get(ROUTE, () => HttpResponse.error()));
  const { result } = renderAddress();
  await waitFor(() => {
    expect(result.current.isUnreachable).toBe(true);
  });
  return result;
}

describe('useGoogleSignUpAddress', () => {
  it('knows nothing while the address is read', () => {
    const { result } = renderAddress();

    expect(result.current).toMatchObject({
      account: undefined,
      isExpired: false,
      isUnreachable: false,
      isRetrying: false,
    });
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

  it('stays unreachable while it reads again, then gives the address', async () => {
    const result = await renderUnreachable();
    expect(result.current.isRetrying).toBe(false);
    const release = holdReads();

    let retrying: Promise<unknown> = Promise.resolve();
    act(() => {
      retrying = result.current.retry();
    });
    await waitFor(() => {
      expect(result.current.isRetrying).toBe(true);
    });
    expect(result.current).toMatchObject({ account: undefined, isUnreachable: true });

    release(HttpResponse.json(MOCK_GOOGLE_SIGN_UP));
    await act(() => retrying);

    expect(result.current).toMatchObject({
      account: MOCK_GOOGLE_SIGN_UP,
      isExpired: false,
      isUnreachable: false,
      isRetrying: false,
    });
  });

  it('stays unreachable when the API is still out of reach', async () => {
    const result = await renderUnreachable();

    await act(() => result.current.retry());

    expect(result.current).toMatchObject({
      account: undefined,
      isExpired: false,
      isUnreachable: true,
      isRetrying: false,
    });
  });

  it('tells an expired sign-up when the new read finds it so', async () => {
    const result = await renderUnreachable();
    mockAuthState.googleSignUp = undefined;
    server.resetHandlers();

    await act(() => result.current.retry());

    expect(result.current).toMatchObject({
      account: undefined,
      isExpired: true,
      isUnreachable: false,
      isRetrying: false,
    });
  });

  it('reads again harmlessly once the address is known', async () => {
    const { result } = renderAddress();
    await waitFor(() => {
      expect(result.current.account).toEqual(MOCK_GOOGLE_SIGN_UP);
    });

    await act(() => result.current.retry());

    expect(result.current).toMatchObject({
      account: MOCK_GOOGLE_SIGN_UP,
      isUnreachable: false,
      isRetrying: false,
    });
  });
});
