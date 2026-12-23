import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { visuallyHiddenOnPhone } from '../../../../../styles/visibility.css';
import { findAxeViolations } from '../../../../../test/axe';
import { DemoLockedCard } from './DemoLockedCard';

describe('DemoLockedCard', () => {
  it('shows a title, which a phone only reads, and why the card is locked', async () => {
    const { container } = render(
      <DemoLockedCard title="Mot de passe">Rien à changer.</DemoLockedCard>,
    );

    const title = screen.getByRole('heading', { level: 2, name: 'Mot de passe' });
    expect([...title.classList]).toEqual(expect.arrayContaining(visuallyHiddenOnPhone.split(' ')));
    expect(screen.getByText('Rien à changer.')).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
