import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';

describe('LegalNoticePage', () => {
  it('tells who publishes Fanal, without a session, as the LegalNotice mockup', async () => {
    const { container } = await renderApp({ path: '/mentions-legales' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mentions légales' }),
    ).toBeVisible();
    expect(document.title).toBe('Fanal, mentions légales');
    expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).toBeNull();
    const contents = screen.getByRole('navigation', { name: 'Sur cette page' });
    expect(
      within(contents)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href')),
    ).toEqual(['#editeur', '#hebergement', '#conditions', '#marques', '#donnees']);
    expect(screen.getByRole('region', { name: 'Éditeur' })).toHaveTextContent(
      'ÉditeurAdam Issoufi, projet personnelResponsable de la publicationAdam IssoufiAdresse postale[À COMPLÉTER PAR ADAM]Contactfanal@issoufi.fr',
    );
    expect(screen.getByRole('region', { name: 'Hébergement' })).toHaveTextContent(
      'Neon, région de Francfort, [ADRESSE À COMPLÉTER PAR ADAM]',
    );
    expect(screen.getAllByText(/À COMPLÉTER PAR ADAM\]$/u)).toHaveLength(5);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leads to the privacy policy, then back', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/mentions-legales' });
    const data = await screen.findByRole('region', { name: 'Données personnelles' });

    await user.click(within(data).getByRole('link', { name: 'politique de confidentialité' }));

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Politique de confidentialité' }),
    ).toBeVisible();
    expect(history.location.pathname).toBe('/confidentialite');
    await user.click(screen.getByRole('link', { name: 'Mentions légales' }));
    expect(history.location.pathname).toBe('/mentions-legales');
  });

  it('leads to the sign-in from its top bar', async () => {
    const user = userEvent.setup();
    const { history } = await renderApp({ path: '/mentions-legales' });

    await user.click(await screen.findByRole('link', { name: 'Se connecter' }));

    expect(history.location.pathname).toBe('/connexion');
  });
});
