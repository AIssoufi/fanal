import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it } from 'vitest';

import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { renderApp } from '../../../test/router';
import { signInWithMocks } from '../../../test/session';

describe('AccountsPage', () => {
  it('shows the team under the name of the workspace, in the layout', async () => {
    await signInWithMocks();
    await renderApp({ path: '/comptes' });

    const main = screen.getByRole('main');
    const title = within(main).getByRole('heading', { level: 1, name: 'Comptes et équipe' });
    expect(title.closest('header')).toHaveTextContent(
      /^Espace de travail Maison LumenComptes et équipe$/,
    );
    expect(document.title).toBe('Fanal, comptes');
    expect(await within(main).findByRole('heading', { name: 'Équipe' })).toBeInTheDocument();
    expect(within(main).getAllByRole('listitem')).toHaveLength(2);
  });

  it('shows the server error page when the team cannot be read', async () => {
    await signInWithMocks();
    server.use(http.get(apiUrl('/members'), () => HttpResponse.json({}, { status: 503 })));

    await renderApp({ path: '/comptes' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
  });
});
