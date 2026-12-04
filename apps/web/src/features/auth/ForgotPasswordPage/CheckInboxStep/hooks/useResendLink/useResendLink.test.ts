import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { mockAuthState } from '../../../../../../mocks/auth/state';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper } from '../../../../../../test/query';
import { useResendLink } from './useResendLink';

/** Bodies that reached `POST /auth/password-reset`, in order. */
type SentBodies = unknown[];

/**
 * Records the bodies of the requests for a link, which the mocks still answer.
 *
 * @returns The bodies, filled as the requests leave.
 */
function recordRequests(): SentBodies {
  const bodies: SentBodies = [];
  server.use(
    http.post(apiUrl('/auth/password-reset'), async ({ request }) => {
      bodies.push(await request.clone().json());
      return undefined;
    }),
  );
  return bodies;
}

describe('useResendLink', () => {
  it('starts without a new request', () => {
    const { result } = renderHook(() => useResendLink({ email: 'camille@maisonlumen.fr' }), {
      wrapper: createQueryWrapper(),
    });

    expect(result.current).toMatchObject({ isResent: false, isSending: false, error: undefined });
  });

  it('asks again for the same address, then tells it is resent', async () => {
    const bodies = recordRequests();
    const { result } = renderHook(() => useResendLink({ email: 'camille@maisonlumen.fr' }), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.resend();
    });

    await waitFor(() => {
      expect(result.current.isResent).toBe(true);
    });
    expect(bodies).toEqual([{ email: 'camille@maisonlumen.fr' }]);
    expect(mockAuthState.resetLinks.get('mock-reset-1')?.status).toBe('active');
  });

  it('sends one request at a time', async () => {
    let requestCount = 0;
    let answer: () => void = () => undefined;
    server.use(
      http.post(apiUrl('/auth/password-reset'), async () => {
        requestCount += 1;
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        return new HttpResponse(null, { status: 202 });
      }),
    );
    const { result } = renderHook(() => useResendLink({ email: 'camille@maisonlumen.fr' }), {
      wrapper: createQueryWrapper(),
    });
    act(() => {
      result.current.resend();
    });
    await waitFor(() => {
      expect(result.current.isSending).toBe(true);
      expect(requestCount).toBe(1);
    });

    act(() => {
      result.current.resend();
    });
    answer();

    await waitFor(() => {
      expect(result.current.isResent).toBe(true);
    });
    expect(requestCount).toBe(1);
  });

  it('tells why a new request failed, and is not resent', async () => {
    server.use(
      http.post(apiUrl('/auth/password-reset'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/too-many-attempts', status: 429 },
          { status: 429, headers: { 'Retry-After': '600' } },
        ),
      ),
    );
    const { result } = renderHook(() => useResendLink({ email: 'camille@maisonlumen.fr' }), {
      wrapper: createQueryWrapper(),
    });

    act(() => {
      result.current.resend();
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Trop de tentatives. Réessayez dans 10 minutes.');
    });
    expect(result.current.isResent).toBe(false);
  });

  it('forgets the error once a new request succeeds', async () => {
    server.use(
      http.post(apiUrl('/auth/password-reset'), () => HttpResponse.error(), { once: true }),
    );
    const { result } = renderHook(() => useResendLink({ email: 'camille@maisonlumen.fr' }), {
      wrapper: createQueryWrapper(),
    });
    act(() => {
      result.current.resend();
    });
    await waitFor(() => {
      expect(result.current.error).toBe(
        'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
      );
    });

    act(() => {
      result.current.resend();
    });

    await waitFor(() => {
      expect(result.current.isResent).toBe(true);
    });
    expect(result.current.error).toBeUndefined();
  });

  it('sends an empty address without one, which the API refuses', async () => {
    const bodies = recordRequests();
    const { result } = renderHook(() => useResendLink(), { wrapper: createQueryWrapper() });

    act(() => {
      result.current.resend();
    });

    await waitFor(() => {
      expect(result.current.error).toBe('Saisissez une adresse e-mail complète.');
    });
    expect(bodies).toEqual([{ email: '' }]);
  });
});
