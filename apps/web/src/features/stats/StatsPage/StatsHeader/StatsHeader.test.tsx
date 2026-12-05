import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { StatsHeader } from './StatsHeader';

describe('StatsHeader', () => {
  it('shows the title, the data line with the period and the pressed period', async () => {
    const { container } = render(<StatsHeader period="90d" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Statistiques' })).toBeInTheDocument();
    expect(screen.getByText(/^Données de démonstration/u)).toHaveTextContent(
      'Données de démonstration · 3 derniers mois',
    );
    expect(screen.getByRole('button', { name: '3 mois' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: 'Période' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives the period that the user presses', async () => {
    const user = userEvent.setup();
    const onPeriodChange = vi.fn();
    render(<StatsHeader period="30d" onPeriodChange={onPeriodChange} />);

    await user.click(screen.getByRole('button', { name: '7 jours' }));
    await user.click(screen.getByRole('button', { name: '30 jours' }));

    expect(onPeriodChange.mock.calls).toEqual([['7d']]);
  });

  it('shows 30 days without props, and lets a press go without a handler', async () => {
    const user = userEvent.setup();
    render(<StatsHeader />);

    expect(screen.getByRole('button', { name: '30 jours' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: '7 jours' }));
    expect(screen.getByText(/^Données de démonstration/u)).toHaveTextContent(
      'Données de démonstration · 30 derniers jours',
    );
  });
});
