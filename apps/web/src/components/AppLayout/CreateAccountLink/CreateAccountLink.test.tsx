import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { sessionStore } from '../../../api/session/store';
import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { renderWithRouter } from '../../../test/router';
import { openDemoTestSession } from '../../../test/session';
import { ToastProvider } from '../../ToastProvider/ToastProvider';
import { CreateAccountLink } from './CreateAccountLink';

/**
 * Renders the link on the dashboard of the demo, inside the toasts of the app.
 *
 * @returns The render result with the router.
 */
async function renderInDemo() {
  await openDemoTestSession();
  return renderWithRouter({
    ui: (
      <ToastProvider>
        <CreateAccountLink className="custom" />
      </ToastProvider>
    ),
    path: '/',
  });
}

describe('CreateAccountLink', () => {
  it('renders without props', async () => {
    await renderWithRouter({ ui: <CreateAccountLink />, path: '/' });

    expect(screen.getByRole('link', { name: 'Créer mon compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
  });

  it('signs the visitor out of the demo, then opens the sign-up page', async () => {
    const user = userEvent.setup();
    const { router } = await renderInDemo();
    expect(screen.getByRole('link', { name: 'Créer mon compte' })).toHaveClass('custom');

    await user.click(screen.getByRole('link', { name: 'Créer mon compte' }));

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/inscription');
    });
    expect(sessionStore.getState().session).toBeNull();
  });

  it('keeps the visitor in the demo when the API cannot be reached', async () => {
    const user = userEvent.setup();
    server.use(http.post(apiUrl('/auth/logout'), () => HttpResponse.error()));
    const { router } = await renderInDemo();

    await user.click(screen.getByRole('link', { name: 'Créer mon compte' }));

    expect(
      await screen.findByText('Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.'),
    ).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
    expect(sessionStore.getState().session?.user.is_demo).toBe(true);
    expect(screen.getByRole('link', { name: 'Créer mon compte' })).not.toHaveAttribute(
      'aria-disabled',
    );
  });
});
