import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { MonthSummary } from './MonthSummary';

describe('MonthSummary', () => {
  it('counts nothing and tells that nothing is planned without props', () => {
    render(<MonthSummary />);

    expect(screen.getAllByText('0')).toHaveLength(4);
    expect(screen.getByText('Rien de prévu d’ici la fin du mois.')).toBeInTheDocument();
  });

  it('shows the counters and the upcoming posts of the Calendar mockup', async () => {
    const { container } = render(
      <MonthSummary
        counts={{ scheduled: 7, pendingReview: 2, draft: 3, published: 1 }}
        upcoming={[
          {
            id: 'portrait',
            date: '2026-12-03',
            time: '12:00',
            title: 'Portrait de verrier',
            status: 'scheduled',
            networks: ['linkedin'],
          },
          {
            id: 'ouverture',
            date: '2026-12-05',
            time: '10:00',
            title: 'Ouverture du week-end',
            status: 'scheduled',
            networks: ['facebook', 'x'],
          },
        ]}
      />,
    );

    expect(screen.getByText('Programmées').previousElementSibling).toHaveTextContent('7');
    expect(screen.getByText('À valider').previousElementSibling).toHaveTextContent('2');
    expect(screen.getByText('Brouillons').previousElementSibling).toHaveTextContent('3');
    expect(screen.getByText('Publiées').previousElementSibling).toHaveTextContent('1');
    const labels = screen
      .getAllByText(/^(?:Programmées|À valider|Brouillons|Publiées)$/u)
      .map((node) => node.textContent);
    // The order of the Calendar mockup, two by two.
    expect(labels).toEqual(['Programmées', 'À valider', 'Brouillons', 'Publiées']);
    const upcoming = screen.getByRole('heading', { name: 'À venir' }).closest('section');
    if (!(upcoming instanceof HTMLElement)) {
      throw new Error('No « À venir ».');
    }
    const items = within(upcoming).getAllByRole('listitem');
    expect(items[0]).toHaveTextContent('jeu.3Portrait de verrier12 h 00 · LinkedIn');
    expect(items[1]).toHaveTextContent('sam.5Ouverture du week-end10 h 00 · Facebook, X');
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
