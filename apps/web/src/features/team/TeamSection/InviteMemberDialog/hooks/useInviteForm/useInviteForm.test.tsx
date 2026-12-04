import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { server } from '../../../../../../mocks/server';
import { DEMO_INVITATION, DEMO_VIEWER_INVITATION } from '../../../../../../mocks/team/constants';
import { mockTeamState } from '../../../../../../mocks/team/state';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper } from '../../../../../../test/query';
import { openTestSession } from '../../../../../../test/session';
import { useInviteForm } from './useInviteForm';

/** Message of an incomplete address, from the mockup. */
const INVALID_EMAIL = 'Saisissez une adresse e-mail complète, par exemple lea@maisonlumen.fr.';

/**
 * Renders the hook with a session of the demo account, an admin.
 *
 * @returns The result of the hook.
 */
function renderForm() {
  openTestSession();
  return renderHook(() => useInviteForm(), { wrapper: createQueryWrapper() }).result;
}

describe('useInviteForm', () => {
  it('starts as the mockup: no address, an editor whose posts go through a review', () => {
    const result = renderForm();

    expect(result.current).toMatchObject({
      email: '',
      role: 'editor',
      requiresReview: true,
      emailError: undefined,
      failure: undefined,
      sent: undefined,
      isSending: false,
    });
  });

  it('refuses an incomplete address only once the user tries to send it', () => {
    const result = renderForm();
    act(() => {
      result.current.setEmail('lea@maisonlumen');
    });
    expect(result.current.emailError).toBeUndefined();

    let hasLeft = true;
    act(() => {
      hasLeft = result.current.send();
    });

    expect(hasLeft).toBe(false);
    expect(result.current.emailError).toBe(INVALID_EMAIL);
    act(() => {
      result.current.setEmail('lea@maisonlumen.fr');
    });
    expect(result.current.emailError).toBeUndefined();
    expect(mockTeamState.invitations.map(({ token }) => token)).toEqual([
      DEMO_INVITATION.token,
      DEMO_VIEWER_INVITATION.token,
    ]);
  });

  it('sends the invitation, then goes back to an empty address with the same role', async () => {
    const result = renderForm();
    act(() => {
      result.current.setEmail(' lea@maisonlumen.fr ');
      result.current.setRole('viewer');
    });

    act(() => {
      result.current.send();
    });

    await waitFor(() => {
      expect(result.current.sent).toMatchObject({ email: 'lea@maisonlumen.fr', role: 'viewer' });
    });
    expect(result.current.sent?.requires_review).toBe(false);

    act(() => {
      result.current.inviteAnother();
    });
    expect(result.current).toMatchObject({ email: '', role: 'viewer', sent: undefined });
    expect(result.current.emailError).toBeUndefined();
  });

  it('tells a member of the workspace under the address, until it changes', async () => {
    const result = renderForm();
    act(() => {
      result.current.setEmail('hugo@maisonlumen.fr');
    });

    act(() => {
      result.current.send();
    });

    await waitFor(() => {
      expect(result.current.emailError).toBe('Cette personne fait déjà partie de l’équipe.');
    });
    act(() => {
      result.current.setEmail('hugo.martin@maisonlumen.fr');
    });
    expect(result.current.emailError).toBeUndefined();
  });

  it('tells a failure above the buttons, until the next try', async () => {
    const result = renderForm();
    server.use(http.post(apiUrl('/invitations'), () => HttpResponse.error()));
    act(() => {
      result.current.setEmail('lea@maisonlumen.fr');
    });

    act(() => {
      result.current.send();
    });

    await waitFor(() => {
      expect(result.current.failure).toBe(
        'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
      );
    });
    expect(result.current.emailError).toBeUndefined();

    server.resetHandlers();
    act(() => {
      result.current.send();
    });
    expect(result.current.failure).toBeUndefined();
    await waitFor(() => {
      expect(result.current.sent?.email).toBe('lea@maisonlumen.fr');
    });
  });
});
