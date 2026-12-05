import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { DemoPasswordCard } from './DemoPasswordCard';

describe('DemoPasswordCard', () => {
  it('tells that the demo account has no password to change, without a form', async () => {
    const { container } = render(<DemoPasswordCard />);

    expect(screen.getByRole('heading', { name: 'Mot de passe' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Le compte de démonstration n’a pas de mot de passe à changer : il s’ouvre depuis ' +
          '« Essayer la démo », sur la page de connexion.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Pas de mot de passe à changer : le compte s’ouvre depuis « Essayer la démo ».',
      ),
    ).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
