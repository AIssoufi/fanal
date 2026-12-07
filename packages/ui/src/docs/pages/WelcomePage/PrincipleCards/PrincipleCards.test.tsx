import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { PRINCIPLES } from '../constants';
import { PrincipleCards } from './PrincipleCards';

describe('PrincipleCards', () => {
  it('shows the three principles of the SbWelcome mockup, each with its drawing', async () => {
    const { container } = render(<PrincipleCards principles={PRINCIPLES.items} />);

    expect(
      screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent),
    ).toEqual([
      'Des jetons, jamais de valeurs en dur',
      'Accessible par défaut',
      'Écrit pour de vrais écrans',
    ]);
    expect(container.querySelectorAll('svg')).toHaveLength(3);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders nothing without principles', () => {
    const { container } = render(<PrincipleCards />);

    expect(container).toBeEmptyDOMElement();
  });
});
