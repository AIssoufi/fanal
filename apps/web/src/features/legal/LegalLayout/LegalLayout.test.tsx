import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { openTestSession } from '../../../test/session';
import { LegalLayout } from './LegalLayout';

describe('LegalLayout', () => {
  it('leads to the sign-in from its logo and its button, above the page', async () => {
    const { container } = await renderWithRouter({
      ui: (
        <LegalLayout>
          <h1>Mentions légales</h1>
        </LegalLayout>
      ),
    });

    expect(screen.getByRole('banner')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Fanal, aller à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(screen.getByRole('link', { name: 'Se connecter' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading', { level: 1 }));
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leads a signed-in member back to the app from its logo and its button', async () => {
    openTestSession();
    const { container } = await renderWithRouter({
      ui: (
        <LegalLayout>
          <h1>Politique de confidentialité</h1>
        </LegalLayout>
      ),
    });

    expect(screen.getByRole('link', { name: 'Fanal, retour à l’application' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.getByRole('link', { name: 'Retour à l’application' })).toHaveAttribute(
      'href',
      '/',
    );
    expect(screen.queryByRole('link', { name: 'Se connecter' })).not.toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders the page of the route without children', async () => {
    await renderWithRouter({ ui: <LegalLayout /> });

    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});
