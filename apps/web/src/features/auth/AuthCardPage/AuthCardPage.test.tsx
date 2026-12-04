import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import { AuthCardPage } from './AuthCardPage';
import * as styles from './AuthCardPage.css';
import type { AuthCardWidth } from './types';

describe('AuthCardPage', () => {
  it('links the brand back to the sign-in, and shows its content in the card', async () => {
    const { container } = await renderWithRouter({
      ui: (
        <AuthCardPage width="narrow">
          <h1>Mot de passe oublié</h1>
        </AuthCardPage>
      ),
    });

    expect(screen.getByRole('link', { name: 'Fanal, retour à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(screen.getByRole('heading', { name: 'Mot de passe oublié' }).parentElement).toHaveClass(
      styles.card({ width: 'narrow' }),
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders the wide card, empty, without props', async () => {
    await renderWithRouter({ ui: <AuthCardPage /> });

    const card = screen.getByRole('link').nextElementSibling;
    expect(card).toHaveClass(styles.card({ width: 'wide' }));
    expect(card).toBeEmptyDOMElement();
  });

  it('renders the wide card for an unknown width', async () => {
    await renderWithRouter({
      ui: (
        <AuthCardPage width={'huge' as AuthCardWidth}>
          <p>Contenu</p>
        </AuthCardPage>
      ),
    });

    expect(screen.getByText('Contenu').parentElement).toHaveClass(styles.card({ width: 'wide' }));
  });
});
