import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../api/session/store';
import { server } from '../../mocks/server';
import { apiUrl } from '../../mocks/utils';
import { createQueryWrapper } from '../../test/query';
import { openTestSession } from '../../test/session';
import { useUserTimeZone } from './useUserTimeZone';

/**
 * Makes `GET /me` answer a profile whose time zone is the one given, and counts its requests.
 *
 * @param timeZone Time zone of the profile.
 * @returns The requests so far.
 */
function answerTimeZone(timeZone: string): { count: number } {
  const requests = { count: 0 };
  server.use(
    http.get(apiUrl('/me'), () => {
      requests.count += 1;
      return HttpResponse.json({
        id: 'a3f1c2d4-1111-4b5c-9d6e-7f8091a2b3c4',
        email: 'camille@maisonlumen.fr',
        name: 'Camille Roux',
        time_zone: timeZone,
        password_changed_at: null,
        session_started_at: null,
      });
    }),
  );
  return requests;
}

describe('useUserTimeZone', () => {
  it('follows Paris without a session, and reads nothing', () => {
    const requests = answerTimeZone('America/Montreal');

    const { result } = renderHook(() => useUserTimeZone(), { wrapper: createQueryWrapper() });

    expect(result.current).toBe('Europe/Paris');
    expect(requests.count).toBe(0);
  });

  it('follows the time zone of the profile once read', async () => {
    answerTimeZone('America/Montreal');
    openTestSession();

    const { result } = renderHook(() => useUserTimeZone(), { wrapper: createQueryWrapper() });

    expect(result.current).toBe('Europe/Paris');
    await waitFor(() => {
      expect(result.current).toBe('America/Montreal');
    });
  });

  it.each(['Europe/Lumen', ''])(
    'follows Paris for a time zone that Intl does not know: %j',
    async (timeZone) => {
      const requests = answerTimeZone(timeZone);
      openTestSession();

      const { result } = renderHook(() => useUserTimeZone(), { wrapper: createQueryWrapper() });

      await waitFor(() => {
        expect(requests.count).toBe(1);
      });
      expect(result.current).toBe('Europe/Paris');
    },
  );

  it('follows Paris when the profile cannot be read', async () => {
    let requests = 0;
    server.use(
      http.get(apiUrl('/me'), () => {
        requests += 1;
        return new HttpResponse(null, { status: 500 });
      }),
    );
    openTestSession();

    const { result } = renderHook(() => useUserTimeZone(), { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(requests).toBeGreaterThan(0);
    });
    expect(result.current).toBe('Europe/Paris');
  });

  it('waits for a new session after the session expired', async () => {
    const requests = answerTimeZone('Asia/Tokyo');
    openTestSession();
    act(() => {
      sessionStore.getState().expireSession();
    });

    const { result } = renderHook(() => useUserTimeZone(), { wrapper: createQueryWrapper() });
    expect(requests.count).toBe(0);

    act(() => {
      openTestSession();
    });

    await waitFor(() => {
      expect(result.current).toBe('Asia/Tokyo');
    });
  });
});
