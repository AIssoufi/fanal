import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { AuthorizeStep } from './AuthorizeStep';

describe('AuthorizeStep', () => {
  it.each([
    ['facebook', 'Facebook'],
    ['linkedin', 'LinkedIn'],
    ['youtube', 'YouTube'],
    ['tiktok', 'TikTok'],
    ['x', 'X'],
  ])('tells that the connection to %s is simulated', (network, name) => {
    render(<AuthorizeStep network={network} />);

    expect(
      screen.getByText(
        `La connexion à ${name} est simulée : rien n’est envoyé au réseau et aucun mot de passe n’est demandé. Fanal ajoute un compte simulé au nom de l’espace.`,
      ),
    ).toBeInTheDocument();
  });

  it('tells what Fanal may and may not do', async () => {
    const { container } = render(<AuthorizeStep network="linkedin" />);

    const granted = screen.getByRole('list', { name: 'Fanal pourra' });
    const refused = screen.getByRole('list', { name: 'Fanal ne pourra pas' });
    expect(
      within(granted)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Publier et programmer des publications en votre nom',
      'Lire les statistiques de vos publications',
    ]);
    expect(
      within(refused)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Lire vos messages privés',
      'Modifier votre mot de passe ou vos informations de profil',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([undefined, '', 'myspace'])('renders nothing for %j', (network) => {
    const { container } = render(<AuthorizeStep network={network} />);

    expect(container).toBeEmptyDOMElement();
  });
});
