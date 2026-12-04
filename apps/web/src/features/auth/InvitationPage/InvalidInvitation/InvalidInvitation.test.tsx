import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { renderWithRouter } from '../../../../test/router';
import { InvalidInvitation } from './InvalidInvitation';

describe('InvalidInvitation', () => {
  it('tells that the link no longer works, and leads back to the sign-in', async () => {
    const { container } = await renderWithRouter({
      ui: <InvalidInvitation />,
      path: '/invitation',
    });

    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Ce lien d’invitation ne fonctionne plus',
    });
    expect(title).not.toHaveFocus();
    expect(
      screen.getByText(
        'Il a expiré, a déjà servi ou une invitation plus récente l’a remplacé. Demandez-en une nouvelle à un administrateur de l’équipe.',
      ),
    ).toBeVisible();
    expect(screen.getByRole('link', { name: 'Retour à la connexion' })).toHaveAttribute(
      'href',
      '/connexion',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('takes the focus on its title when it replaces the form', async () => {
    await renderWithRouter({ ui: <InvalidInvitation autoFocus />, path: '/invitation' });

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
});
