import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { PROBLEM_TYPE_BASE } from '../../../api/constants';
import { sessionStore } from '../../../api/session/store';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { openDemoTestSession, openTestSession } from '../../../test/session';
import { DemoResetDialog } from './DemoResetDialog';

/** Name of the dialog, from the DemoAccess mockup. */
const TITLE = 'La démo a été remise à zéro';

/**
 * Renders the dialog on the calendar of the demo, whose session the reset of the night closed.
 *
 * @returns The render result with the router, and the dialog.
 */
async function renderAfterReset() {
  await openDemoTestSession();
  const view = await renderWithRouter({ ui: <DemoResetDialog />, path: '/calendrier' });
  act(() => {
    sessionStore.getState().expireSession();
  });
  const dialog = screen.getByRole('alertdialog', { name: TITLE });
  return { ...view, dialog };
}

describe('DemoResetDialog', () => {
  it('stays closed without an expired session', async () => {
    await renderWithRouter({ ui: <DemoResetDialog />, path: '/' });

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('stays closed while the demo session is valid', async () => {
    await openDemoTestSession();
    await renderWithRouter({ ui: <DemoResetDialog />, path: '/' });

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('stays closed when the session of another account expires', async () => {
    openTestSession();
    await renderWithRouter({ ui: <DemoResetDialog />, path: '/' });

    act(() => {
      sessionStore.getState().expireSession();
    });

    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('opens with the texts of the mockup, its title focused, and no close button', async () => {
    const { dialog } = await renderAfterReset();

    expect(dialog).toHaveAccessibleDescription(
      'Chaque nuit, l’espace Maison Lumen revient à son état de départ et les visiteurs sont ' +
        'déconnectés. Vos changements n’ont pas été gardés.',
    );
    expect(within(dialog).getByRole('heading', { name: TITLE })).toHaveFocus();
    expect(within(dialog).getByRole('button', { name: 'Rouvrir la démo' })).toBeEnabled();
    expect(within(dialog).getByRole('link', { name: 'Aller à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(within(dialog).queryByRole('button', { name: 'Fermer' })).toBeNull();
    expect(await findAxeViolations(dialog)).toEqual([]);
  });

  it('puts « Rouvrir la démo », the main action, after « Aller à la connexion »', async () => {
    const { dialog } = await renderAfterReset();

    const goToLogin = within(dialog).getByRole('link', { name: 'Aller à la connexion' });
    const reopen = within(dialog).getByRole('button', { name: 'Rouvrir la démo' });
    expect(goToLogin.compareDocumentPosition(reopen)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('reopens the demo on the dashboard with « Rouvrir la démo »', async () => {
    const user = userEvent.setup();
    const { dialog, router } = await renderAfterReset();

    await user.click(within(dialog).getByRole('button', { name: 'Rouvrir la démo' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/');
    });
    expect(sessionStore.getState().session?.user.is_demo).toBe(true);
    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('says that the demo opens while the request runs', async () => {
    const user = userEvent.setup();
    const { dialog } = await renderAfterReset();
    let answer: (() => void) | undefined;
    server.use(
      http.post(apiUrl('/auth/demo'), async () => {
        await new Promise<void>((resolve) => {
          answer = resolve;
        });
        return HttpResponse.error();
      }),
    );

    await user.click(within(dialog).getByRole('button', { name: 'Rouvrir la démo' }));

    const button = within(dialog).getByRole('button', { name: 'Ouverture de la démo…' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    answer?.();
    expect(
      await within(dialog).findByRole('button', { name: 'Rouvrir la démo' }),
    ).not.toHaveAttribute('aria-busy', 'true');
  });

  it('tells a demo without data politely, and lets the visitor try again', async () => {
    const user = userEvent.setup();
    const { dialog } = await renderAfterReset();
    server.use(
      http.post(apiUrl('/auth/demo'), () =>
        HttpResponse.json(
          { type: `${PROBLEM_TYPE_BASE}demo-unavailable`, title: 'Demo unavailable', status: 503 },
          { status: 503, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    );

    await user.click(within(dialog).getByRole('button', { name: 'Rouvrir la démo' }));

    expect(await within(dialog).findByRole('status')).toHaveTextContent(
      'La démo n’est pas prête pour le moment. Réessayez dans quelques minutes.',
    );
    expect(within(dialog).getByRole('button', { name: 'Rouvrir la démo' })).toBeEnabled();
    expect(sessionStore.getState().session).toBeNull();
  });

  it('tells a lost network as an alert', async () => {
    const user = userEvent.setup();
    const { dialog } = await renderAfterReset();
    server.use(http.post(apiUrl('/auth/demo'), () => HttpResponse.error()));

    await user.click(within(dialog).getByRole('button', { name: 'Rouvrir la démo' }));

    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'La démo ne répond pas pour le moment. Réessayez dans un instant.',
    );
  });

  it('forgets the session and opens the sign-in page with « Aller à la connexion »', async () => {
    const user = userEvent.setup();
    const { dialog, router } = await renderAfterReset();

    await user.click(within(dialog).getByRole('link', { name: 'Aller à la connexion' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/connexion');
    });
    expect(sessionStore.getState().expiredSession).toBeNull();
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });
});
