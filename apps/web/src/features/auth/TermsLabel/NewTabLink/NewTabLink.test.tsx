import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../../../test/router';
import { NewTabLink } from './NewTabLink';

describe('NewTabLink', () => {
  it('opens its page at its section in a new tab, its name ending with the hint', async () => {
    await renderWithRouter({
      ui: (
        <NewTabLink to="/mentions-legales" hash="conditions">
          conditions d’utilisation
        </NewTabLink>
      ),
    });

    const link = screen.getByRole('link', { name: 'conditions d’utilisation (nouvel onglet)' });
    expect(link).toHaveAttribute('href', '/mentions-legales#conditions');
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('shows its text alone', async () => {
    await renderWithRouter({
      ui: <NewTabLink to="/confidentialite">politique de confidentialité</NewTabLink>,
    });

    expect(screen.getByRole('link')).toHaveTextContent(/^politique de confidentialité$/u);
  });

  it('leads to the mentions légales without props, named by its hint', async () => {
    await renderWithRouter({ ui: <NewTabLink /> });

    expect(screen.getByRole('link', { name: '(nouvel onglet)' })).toHaveAttribute(
      'href',
      '/mentions-legales',
    );
  });
});
