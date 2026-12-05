import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import type { InvitationPreviewResponse } from '../../../../../../api/types';
import { DEMO_INVITATION } from '../../../../../../mocks/team/constants';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { useInvitationLink } from './useInvitationLink';

/** Invitation of the demo, as the API tells it. */
const DEMO_PREVIEW: InvitationPreviewResponse = {
  email: 'lea@maisonlumen.fr',
  workspace_name: 'Maison Lumen',
  invited_by: 'Camille Roux',
  role: 'editor',
  requires_review: true,
  expires_at: '2026-12-12T08:00:00Z',
  has_account: false,
};

/**
 * Renders the hook for a token, inside a data layer of its own.
 *
 * @param token Token of the link, or `undefined` for a link without one.
 * @returns The result of the hook.
 */
function renderLink(token?: string) {
  return renderHook(() => useInvitationLink({ token }), { wrapper: createQueryWrapper() }).result;
}

describe('useInvitationLink', () => {
  it('reads the invitation of the demo', async () => {
    const result = renderLink(DEMO_INVITATION.token);

    expect(result.current).toMatchObject({
      invitation: undefined,
      isInvalid: false,
      isLoading: true,
      isUnreachable: false,
      isRetrying: false,
    });
    await waitFor(() => {
      expect(result.current.invitation).toMatchObject({
        email: 'lea@maisonlumen.fr',
        workspace_name: 'Maison Lumen',
        has_account: false,
      });
    });
    expect(result.current).toMatchObject({
      isInvalid: false,
      isLoading: false,
      isUnreachable: false,
    });
  });

  it.each([undefined, ''])('tells a link without a token %j, without reading', (token) => {
    const queryClient = createTestQueryClient();
    const { result } = renderHook(() => useInvitationLink({ token }), {
      wrapper: createQueryWrapper(queryClient),
    });

    expect(result.current).toMatchObject({
      invitation: undefined,
      isInvalid: true,
      isLoading: false,
      isUnreachable: false,
    });
    expect(queryClient.isFetching()).toBe(0);
  });

  it.each([
    ['an unknown token', 'mock-invitation-unknown'],
    ['a token too long', 'a'.repeat(65)],
  ])('tells a link that no longer works for %s', async (_case, token) => {
    const result = renderLink(token);

    await waitFor(() => {
      expect(result.current.isInvalid).toBe(true);
    });
    expect(result.current.invitation).toBeUndefined();
    expect(result.current.isUnreachable).toBe(false);
    expect(result.current.isLoading).toBe(false);
  });

  it.each([
    ['cannot be reached', () => HttpResponse.error()],
    ['fails', () => HttpResponse.json({ status: 503 }, { status: 503 })],
  ])('keeps the link working when the API %s, then reads it again', async (_case, answer) => {
    server.use(http.get(apiUrl('/invitations/{token}'), answer));
    const result = renderLink(DEMO_INVITATION.token);

    await waitFor(() => {
      expect(result.current.isUnreachable).toBe(true);
    });
    expect(result.current).toMatchObject({
      invitation: undefined,
      isInvalid: false,
      isLoading: false,
      isRetrying: false,
    });

    let release: (() => void) | undefined;
    server.use(
      http.get(
        apiUrl('/invitations/{token}'),
        () =>
          new Promise<Response>((resolve) => {
            release = () => {
              resolve(HttpResponse.json(DEMO_PREVIEW));
            };
          }),
      ),
    );
    let retrying: Promise<unknown> = Promise.resolve();
    act(() => {
      retrying = result.current.retry();
    });
    await waitFor(() => {
      expect(result.current.isRetrying).toBe(true);
    });
    expect(result.current.isUnreachable).toBe(true);
    release?.();
    await act(() => retrying);
    await waitFor(() => {
      expect(result.current.invitation).toMatchObject({ email: 'lea@maisonlumen.fr' });
    });
    expect(result.current).toMatchObject({ isUnreachable: false, isRetrying: false });
  });
});
