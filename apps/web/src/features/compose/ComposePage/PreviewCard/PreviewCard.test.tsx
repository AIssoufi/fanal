import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import { PreviewCard } from './PreviewCard';

/** Facebook, LinkedIn and X accounts of Maison Lumen. */
const CHOSEN = MOCK_ACCOUNTS.filter(({ network }) =>
  ['facebook', 'linkedin', 'x'].includes(network),
);

describe('PreviewCard', () => {
  it('renders without props: it asks for an account', () => {
    render(<PreviewCard />);

    expect(screen.getByRole('heading', { name: 'Aperçu' })).toBeInTheDocument();
    expect(screen.getByText('Rendu indicatif')).toBeInTheDocument();
    expect(
      screen.getByText('Sélectionnez au moins un compte pour voir l’aperçu.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('shows the post on the first network of the post', () => {
    render(<PreviewCard body={'Ligne 1\nLigne 2'} accounts={CHOSEN} />);

    const tabs = screen.getAllByRole('button');
    expect(tabs.map((tab) => tab.textContent)).toEqual(['Facebook', 'LinkedIn', 'X']);
    expect(screen.getByRole('button', { name: 'Facebook' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const post = screen.getByRole('article');
    expect(within(post).getByText('Maison Lumen')).toBeInTheDocument();
    expect(within(post).getByText('@maisonlumen · brouillon')).toBeInTheDocument();
    expect(within(post).getByText(/Ligne 1/u)).toHaveTextContent('Ligne 1 Ligne 2', {
      normalizeWhitespace: true,
    });
    expect(within(post).getByText('J’aime')).toBeInTheDocument();
  });

  it('shows another network when its tab is pressed', async () => {
    render(<PreviewCard body="Bonjour" accounts={CHOSEN} />);

    await userEvent.click(screen.getByRole('button', { name: 'LinkedIn' }));

    expect(screen.getByRole('button', { name: 'LinkedIn' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByText('Page entreprise · brouillon')).toBeInTheDocument();
  });

  it('tells when the post goes out', () => {
    render(<PreviewCard body="Bonjour" accounts={CHOSEN} when="10 déc. à 09 h 30" />);

    expect(screen.getByText('@maisonlumen · 10 déc. à 09 h 30')).toBeInTheDocument();
  });

  it('goes back to the first network once the one shown leaves the post', async () => {
    const { rerender } = render(<PreviewCard body="Bonjour" accounts={CHOSEN} />);
    await userEvent.click(screen.getByRole('button', { name: 'X' }));

    rerender(<PreviewCard body="Bonjour" accounts={CHOSEN.slice(0, 2)} />);

    expect(screen.getByRole('button', { name: 'Facebook' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('tells a text too long for the network shown only', async () => {
    render(<PreviewCard body={'a'.repeat(3001)} accounts={CHOSEN} />);
    expect(screen.queryByText(/dépasse/u)).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'LinkedIn' }));

    expect(
      screen.getByText('Ce texte dépasse de 1 caractère la limite de LinkedIn.'),
    ).toBeInTheDocument();
  });

  it('has no accessibility violation', async () => {
    const { container } = render(<PreviewCard body="Bonjour" accounts={CHOSEN} />);

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
