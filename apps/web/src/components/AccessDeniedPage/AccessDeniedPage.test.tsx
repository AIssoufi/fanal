import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { problemResponse } from '../../mocks/auth/responses';
import { server } from '../../mocks/server';
import { apiUrl } from '../../mocks/utils';
import { findAxeViolations } from '../../test/axe';
import { renderWithRouter } from '../../test/router';
import { openViewerTestSession } from '../../test/session';
import { AccessDeniedPage } from './AccessDeniedPage';

/**
 * Renders the screen in a router, on the editor page that a viewer opened.
 *
 * @returns The render result, with the router.
 */
function renderPage() {
  return renderWithRouter({ ui: <AccessDeniedPage />, path: '/publier' });
}

describe('AccessDeniedPage', () => {
  it('tells a viewer of Maison Lumen what their role allows', async () => {
    await openViewerTestSession();
    const { container } = await renderPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'Vous avez un accès en lecture' }),
    ).toBeVisible();
    expect(
      screen.getByText(
        'Votre rôle de lecteur dans l’espace Maison Lumen permet de consulter le calendrier et les statistiques, mais pas de créer de publication.',
      ),
    ).toBeVisible();
    expect(screen.getByRole('button', { name: 'Demander l’accès rédacteur' })).toBeEnabled();
    expect(screen.getByRole('link', { name: 'Voir le calendrier' })).toHaveAttribute(
      'href',
      '/calendrier',
    );
    expect(document.title).toBe('Fanal, accès refusé');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders without a session, without the name of a workspace', async () => {
    await renderPage();

    expect(
      screen.getByText(
        'Votre rôle de lecteur permet de consulter le calendrier et les statistiques, mais pas de créer de publication.',
      ),
    ).toBeVisible();
  });

  it('sends the request, then tells who received it in place of the buttons', async () => {
    const user = userEvent.setup();
    await openViewerTestSession();
    const { container } = await renderPage();

    await user.click(screen.getByRole('button', { name: 'Demander l’accès rédacteur' }));

    const status = await screen.findByRole('status');
    expect(status).toHaveTextContent(
      'Demande envoyée à Camille Roux, administrateur. Vous recevrez un e-mail dès sa réponse.',
    );
    expect(status.parentElement).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'Demander l’accès rédacteur' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Voir le calendrier' })).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells why the request failed under the buttons, which stay', async () => {
    const user = userEvent.setup();
    await openViewerTestSession();
    server.use(
      http.post(apiUrl('/access-requests'), () =>
        problemResponse({
          problem: { status: 429, code: 'too-many-attempts', title: 'Too many attempts' },
        }),
      ),
    );
    await renderPage();

    await user.click(screen.getByRole('button', { name: 'Demander l’accès rédacteur' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Vous avez déjà envoyé plusieurs demandes aujourd’hui. Réessayez demain.',
    );
    expect(screen.getByRole('button', { name: 'Demander l’accès rédacteur' })).toBeEnabled();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('disables the button while the request is on its way', async () => {
    const user = userEvent.setup();
    await openViewerTestSession();
    let release: () => void = () => undefined;
    server.use(
      http.post(apiUrl('/access-requests'), async () => {
        await new Promise<void>((resolve) => {
          release = resolve;
        });
        return HttpResponse.json({ admin_name: 'Camille Roux' }, { status: 202 });
      }),
    );
    await renderPage();

    await user.click(screen.getByRole('button', { name: 'Demander l’accès rédacteur' }));

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Demander l’accès rédacteur' })).toBeDisabled();
    });
    release();
    expect(await screen.findByRole('status')).toBeVisible();
  });
});
