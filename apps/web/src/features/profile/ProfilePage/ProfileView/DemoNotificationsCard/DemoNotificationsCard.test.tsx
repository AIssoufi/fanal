import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { DemoNotificationsCard } from './DemoNotificationsCard';

describe('DemoNotificationsCard', () => {
  it('tells that no e-mail leaves the demo, without choices', async () => {
    const { container } = render(<DemoNotificationsCard />);

    expect(screen.getByRole('heading', { name: 'Notifications par e-mail' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Aucun e-mail ne part depuis la démo : les adresses de Maison Lumen sont fictives.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
