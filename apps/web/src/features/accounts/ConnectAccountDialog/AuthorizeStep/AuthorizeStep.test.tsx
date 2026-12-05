import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { AuthorizeStep } from './AuthorizeStep';

describe('AuthorizeStep', () => {
  it('tells the window of the network, then what Fanal may and may not do', async () => {
    const { container } = render(<AuthorizeStep network="linkedin" />);

    expect(
      screen.getByText(
        'Une fenêtre LinkedIn va s’ouvrir. Connectez-vous avec le compte qui gère la page, puis autorisez Fanal.',
      ),
    ).toBeInTheDocument();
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
