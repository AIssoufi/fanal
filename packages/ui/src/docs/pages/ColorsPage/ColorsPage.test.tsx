import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { COLOR_TOKENS } from '../../tokenSource';
import { ColorsPage } from './ColorsPage';

describe('ColorsPage', () => {
  it('shows every color of tokens.json by group, as the SbColors mockup', async () => {
    const { container } = render(<ColorsPage />);

    expect(screen.getByText('Fondations')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Couleurs' })).toBeInTheDocument();
    expect(
      screen.getByText(
        `${String(COLOR_TOKENS.length)} jetons de couleur, chacun avec sa valeur en thème clair ` +
          '(moitié gauche) et sombre (moitié droite). Le code les lit dans vars.color ; une ' +
          'couleur absente d’ici ne s’utilise pas.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent),
    ).toEqual([
      'Surfaces et bordures',
      'Texte',
      'Accent',
      'Navigation',
      'Signal',
      'États',
      'Réseaux',
    ]);
    expect(screen.getAllByRole('listitem')).toHaveLength(COLOR_TOKENS.length);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the themes under the lede, on the page background of each one', () => {
    render(<ColorsPage />);

    const light = screen.getByText('Clair');
    expect(light.firstElementChild).toHaveStyle({ background: '#F4F5F3' });
    expect(screen.getByText('Sombre').firstElementChild).toHaveStyle({ background: '#101215' });
  });

  it('counts the tokens it gets, and files a new one in the first group', () => {
    render(
      <ColorsPage
        tokens={[{ name: 'focus', value: { light: '#0F6B60', dark: '#2FA393' }, usage: 'Focus.' }]}
      />,
    );

    expect(screen.getByText(/^1 jetons de couleur/)).toBeInTheDocument();
    const group = screen.getByRole('heading', { level: 2, name: 'Surfaces et bordures' });
    expect(within(group.parentElement ?? document.body).getByText('focus')).toBeInTheDocument();
  });

  it('renders without tokens or themes', () => {
    render(<ColorsPage tokens={[]} themes={[]} />);

    expect(screen.getByText(/^0 jetons de couleur/)).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });
});
