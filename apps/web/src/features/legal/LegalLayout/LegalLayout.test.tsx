import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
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
});
