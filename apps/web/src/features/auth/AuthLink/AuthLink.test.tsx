import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../../test/router';
import { AuthLink } from './AuthLink';

describe('AuthLink', () => {
  it('opens the page it names', async () => {
    await renderWithRouter({ ui: <AuthLink to="/inscription">Créer un compte</AuthLink> });

    expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
  });

  it('opens the sign-in page without props', async () => {
    await renderWithRouter({ ui: <AuthLink /> });

    expect(screen.getByRole('link')).toHaveAttribute('href', '/connexion');
  });

  it('adds the class it is given to the style of the link', async () => {
    await renderWithRouter({ ui: <AuthLink className="target">Changer de compte</AuthLink> });

    const link = screen.getByRole('link', { name: 'Changer de compte' });
    expect(link).toHaveClass('target');
    expect(link.className.split(' ')).toHaveLength(2);
  });
});
