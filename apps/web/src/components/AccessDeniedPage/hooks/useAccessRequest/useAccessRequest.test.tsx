import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { createQueryWrapper } from '../../../../test/query';
import {
  countRefreshRequests,
  openTestSession,
  openViewerTestSession,
} from '../../../../test/session';
import { useAccessRequest } from './useAccessRequest';

/**
 * Renders the hook inside a data layer of its own.
 *
 * @returns The result of the hook.
 */
function renderRequest() {
  return renderHook(() => useAccessRequest(), { wrapper: createQueryWrapper() }).result;
}

describe('useAccessRequest', () => {
  it('sends the request of a viewer, then names the admin who received it', async () => {
    await openViewerTestSession();
    const result = renderRequest();

    expect(result.current).toMatchObject({
      isSent: false,
      adminName: undefined,
      error: undefined,
      isSending: false,
    });
    act(() => {
      result.current.send();
    });

    await waitFor(() => {
      expect(result.current.isSent).toBe(true);
    });
    expect(result.current).toMatchObject({ adminName: 'Camille Roux', error: undefined });
  });

  it('tells why the request failed, then sends again', async () => {
    await openViewerTestSession();
    server.use(http.post(apiUrl('/access-requests'), () => HttpResponse.error()));
    const refreshes = countRefreshRequests();
    const result = renderRequest();

    act(() => {
      result.current.send();
    });
    await waitFor(() => {
      expect(result.current.error).toBe(
        'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
      );
    });
    expect(result.current.isSent).toBe(false);
    expect(refreshes.count).toBe(0);

    server.resetHandlers();
    act(() => {
      result.current.send();
    });
    await waitFor(() => {
      expect(result.current.isSent).toBe(true);
    });
    expect(result.current.error).toBeUndefined();
  });

  it('tells an admin that they need no access, and renews their session', async () => {
    openTestSession();
    const refreshes = countRefreshRequests();
    const result = renderRequest();

    act(() => {
      result.current.send();
    });

    await waitFor(() => {
      expect(result.current.error).toBe(
        'Votre rôle vous permet déjà de créer des publications\u00a0: rechargez la page.',
      );
    });
    await waitFor(() => {
      expect(refreshes.count).toBe(1);
    });
  });

  it('keeps the message of a role that needs no access when the renewal cannot reach the API', async () => {
    openTestSession();
    server.use(http.post(apiUrl('/auth/refresh'), () => HttpResponse.error()));
    const refreshes = countRefreshRequests();
    const result = renderRequest();

    act(() => {
      result.current.send();
    });

    await waitFor(() => {
      expect(refreshes.count).toBe(1);
    });
    expect(result.current.error).toBe(
      'Votre rôle vous permet déjà de créer des publications\u00a0: rechargez la page.',
    );
    expect(result.current.isSent).toBe(false);
  });
});
