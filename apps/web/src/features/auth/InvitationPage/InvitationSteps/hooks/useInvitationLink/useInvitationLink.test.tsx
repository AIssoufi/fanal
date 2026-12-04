import { renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { DEMO_INVITATION } from '../../../../../../mocks/team/constants';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { useInvitationLink } from './useInvitationLink';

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

    expect(result.current).toEqual({ invitation: undefined, isInvalid: false });
    await waitFor(() => {
      expect(result.current.invitation).toMatchObject({
        email: 'lea@maisonlumen.fr',
        workspace_name: 'Maison Lumen',
        has_account: false,
      });
    });
    expect(result.current.isInvalid).toBe(false);
  });

  it.each([undefined, ''])('tells a link without a token %j, without reading', (token) => {
    const queryClient = createTestQueryClient();
    const { result } = renderHook(() => useInvitationLink({ token }), {
      wrapper: createQueryWrapper(queryClient),
    });

    expect(result.current).toEqual({ invitation: undefined, isInvalid: true });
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
  });

  it('keeps the link working when the API cannot be reached', async () => {
    server.use(http.get(apiUrl('/invitations/{token}'), () => HttpResponse.error()));
    const { result } = renderHook(() => useInvitationLink({ token: DEMO_INVITATION.token }), {
      wrapper: createQueryWrapper(),
    });

    await waitFor(() => {
      expect(result.current.isInvalid).toBe(false);
    });
    expect(result.current.invitation).toBeUndefined();
  });
});
