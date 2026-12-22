import { act, renderHook } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { MEMBERS_QUERY_KEY } from '../../../../../../api/constants';
import { sessionStore } from '../../../../../../api/session/store';
import { invitationQueryOptions } from '../../../../../../api/team';
import { DEMO_ACCOUNT } from '../../../../../../mocks/auth/constants';
import { DEMO_INVITATION } from '../../../../../../mocks/team/constants';
import { mockTeamState } from '../../../../../../mocks/team/state';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { createQueryWrapper, createTestQueryClient } from '../../../../../../test/query';
import { composeDraftStore } from '../../../../../compose/store/composeDraftStore';
import { type UseInvitationFormParams, useInvitationForm } from './useInvitationForm';

/** Message of a link that no longer works, under the button. */
const DEAD_LINK =
  'Ce lien d’invitation n’est plus valable\u00a0: il a expiré, a déjà servi ou a été remplacé.';

/**
 * Renders the hook with its own data layer, which holds the team of another account and the
 * invitation of the demo.
 *
 * @param params Parameters of the hook; the token of the demo by default.
 * @returns The result of the hook and the client of the data layer.
 */
function renderForm(params: UseInvitationFormParams = {}) {
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(MEMBERS_QUERY_KEY, { items: [] });
  queryClient.setQueryData(invitationQueryOptions(DEMO_INVITATION.token).queryKey, {
    email: DEMO_INVITATION.email,
    workspace_name: 'Maison Lumen',
    invited_by: 'Camille Roux',
    role: 'editor',
    requires_review: true,
    expires_at: '2026-12-12T08:00:00Z',
    has_account: false,
  });
  const { result } = renderHook(
    () => useInvitationForm({ token: DEMO_INVITATION.token, ...params }),
    { wrapper: createQueryWrapper(queryClient) },
  );
  return { result, queryClient };
}

/**
 * Types the values of a new member who may send.
 *
 * @param form Form of the hook.
 */
function fillNewMember(form: ReturnType<typeof useInvitationForm>['form']): void {
  act(() => {
    form.setValue('name', ' Léa Moreau ');
    form.setValue('password', 'Verrerie2026');
    form.setValue('terms', true);
  });
}

describe('useInvitationForm', () => {
  it('waits for a name, a new password and the terms of a new member', () => {
    const { result } = renderForm();

    expect(result.current.blocker).toBe('Renseignez votre nom.');
    expect(result.current.passwordChecks.every(({ isMet }) => !isMet)).toBe(true);
    fillNewMember(result.current.form);
    expect(result.current.blocker).toBeUndefined();
    expect(result.current.passwordChecks.every(({ isMet }) => isMet)).toBe(true);
  });

  it('waits for the password alone of an account', () => {
    const { result } = renderForm({ hasAccount: true });

    expect(result.current.blocker).toBe('Saisissez votre mot de passe.');
    act(() => {
      result.current.form.setValue('password', 'court');
    });
    expect(result.current.blocker).toBeUndefined();
  });

  it('creates the account, opens its session and forgets the data of another account', async () => {
    const onAccepted = vi.fn();
    const { result, queryClient } = renderForm({ onAccepted });
    composeDraftStore.getState().startDraft({ ownerId: DEMO_ACCOUNT.id });
    fillNewMember(result.current.form);

    await act(() => result.current.submit());

    expect(onAccepted).toHaveBeenCalledOnce();
    expect(onAccepted).toHaveBeenCalledWith(
      expect.objectContaining({
        user: expect.objectContaining({ name: 'Léa Moreau' }) as unknown,
        workspace: expect.objectContaining({ name: 'Maison Lumen', role: 'editor' }) as unknown,
      }),
    );
    expect(sessionStore.getState().session).toMatchObject({
      user: { email: 'lea@maisonlumen.fr', name: 'Léa Moreau' },
      workspace: { name: 'Maison Lumen', role: 'editor' },
      remember: false,
    });
    expect(queryClient.getQueryData(MEMBERS_QUERY_KEY)).toBeUndefined();
    expect(
      queryClient.getQueryData(invitationQueryOptions(DEMO_INVITATION.token).queryKey),
    ).toBeDefined();
    expect(composeDraftStore.getState().draft).toBeNull();
    expect(mockTeamState.members.at(-1)).toMatchObject({ name: 'Léa Moreau', role: 'editor' });
  });

  it('tells a link that died before the sending, through onInvalidLink', async () => {
    const onInvalidLink = vi.fn();
    const onAccepted = vi.fn();
    const { result } = renderForm({ onInvalidLink, onAccepted });
    mockTeamState.invitations = [];
    fillNewMember(result.current.form);

    await act(() => result.current.submit());

    expect(onInvalidLink).toHaveBeenCalledOnce();
    expect(onAccepted).not.toHaveBeenCalled();
    expect(result.current.formError).toBeUndefined();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('tells a dead link under the button without onInvalidLink', async () => {
    const { result } = renderForm();
    mockTeamState.invitations = [];
    fillNewMember(result.current.form);

    await act(() => result.current.submit());

    expect(result.current.formError).toBe(DEAD_LINK);
  });

  it('puts a wrong password of an account on the field', async () => {
    server.use(
      http.post(apiUrl('/invitations/{token}/accept'), () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/invalid-credentials', status: 401 },
          { status: 401 },
        ),
      ),
    );
    const { result } = renderForm({ hasAccount: true });
    act(() => {
      result.current.form.setValue('password', 'Inconnu2026');
    });

    await act(() => result.current.submit());

    expect(result.current.form.getFieldState('password').error?.message).toBe(
      'Mot de passe incorrect. Vérifiez-le ou choisissez «\u00a0Mot de passe oublié\u00a0?\u00a0».',
    );
    expect(result.current.formError).toBeUndefined();
  });

  it.each([
    ['a member already', 'already-member'],
    ['an account of another workspace', 'member-elsewhere'],
  ])('tells %s apart from the errors, until the next sending', async (_case, code) => {
    server.use(
      http.post(
        apiUrl('/invitations/{token}/accept'),
        () =>
          HttpResponse.json(
            { type: `https://fanal.issoufi.fr/problems/${code}`, status: 409 },
            { status: 409 },
          ),
        { once: true },
      ),
    );
    const onAccepted = vi.fn();
    const { result } = renderForm({ hasAccount: true, onAccepted });
    act(() => {
      result.current.form.setValue('password', 'Lanterne2026');
    });

    await act(() => result.current.submit());

    expect(result.current.refusal).toBe(code);
    expect(result.current.formError).toBeUndefined();
    expect(onAccepted).not.toHaveBeenCalled();
    await act(() => result.current.submit());
    expect(result.current.refusal).toBeUndefined();
  });

  it('tells a lost network under the button, then sends again', async () => {
    server.use(http.post(apiUrl('/invitations/{token}/accept'), () => HttpResponse.error()));
    const onAccepted = vi.fn();
    const { result } = renderForm({ onAccepted });
    fillNewMember(result.current.form);

    await act(() => result.current.submit());

    expect(result.current.formError).toBe(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
    server.resetHandlers();
    await act(() => result.current.submit());
    expect(result.current.formError).toBeUndefined();
    expect(onAccepted).toHaveBeenCalledOnce();
  });

  it('sends nothing while a rule is broken', async () => {
    let reads = 0;
    server.events.on('request:start', () => {
      reads += 1;
    });
    const { result } = renderForm();

    await act(() => result.current.submit());

    expect(reads).toBe(0);
    server.events.removeAllListeners();
  });
});
