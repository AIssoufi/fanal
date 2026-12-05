import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderApp } from '../../../test/router';
import { openTestSession } from '../../../test/session';

describe('PrivacyPage', () => {
  it('tells what Fanal does with the data, as the Privacy mockup', async () => {
    const { container } = await renderApp({ path: '/confidentialite' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Politique de confidentialité' }),
    ).toBeVisible();
    expect(document.title).toBe('Fanal, confidentialité');
    const contents = screen.getByRole('navigation', { name: 'Sur cette page' });
    expect(
      within(contents)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      'Qui traite vos données',
      'Les données traitées',
      'Qui les héberge',
      'Combien de temps',
      'Cookies',
      'Vos droits',
    ]);
    expect(
      within(screen.getByRole('region', { name: 'Qui les héberge' }))
        .getAllByRole('term')
        .map((term) => term.textContent),
    ).toEqual([
      'Cloudflare',
      'Google Cloud Run',
      'Neon',
      'Resend',
      'Sentry',
      'Transferts hors de l’Union européenne',
    ]);
    expect(screen.getByRole('region', { name: 'Vos droits' })).toHaveTextContent(
      'Supprimer son compte depuis l’application : [À COMPLÉTER PAR ADAM]',
    );
    expect(screen.getAllByText('[À COMPLÉTER PAR ADAM]')).toHaveLength(5);
    expect(screen.getAllByRole('link', { name: 'fanal@issoufi.fr' })).toHaveLength(2);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('opens for a signed-in member too, outside the layout of the app', async () => {
    openTestSession();
    await renderApp({ path: '/confidentialite' });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Politique de confidentialité' }),
    ).toBeVisible();
    expect(screen.queryByRole('navigation', { name: 'Navigation principale' })).toBeNull();
  });
});
