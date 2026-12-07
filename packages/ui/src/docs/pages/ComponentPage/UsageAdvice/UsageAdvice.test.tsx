import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { UsageAdvice } from './UsageAdvice';

describe('UsageAdvice', () => {
  it('shows what to do, then what to avoid, each line after its mark', async () => {
    const { container } = render(
      <UsageAdvice
        usage={{
          do: ['Une seule action principale par écran.', '`isLoading` pendant l’appel.'],
          dont: ['Deux boutons principaux côte à côte.'],
        }}
      />,
    );

    const [doList, dontList] = screen.getAllByRole('list');
    expect(screen.getByText('À faire')).toBeInTheDocument();
    expect(screen.getByText('À éviter')).toBeInTheDocument();
    expect(
      within(doList ?? container)
        .getAllByRole('listitem')
        .map(({ textContent }) => textContent),
    ).toEqual(['Une seule action principale par écran.', 'isLoading pendant l’appel.']);
    expect(within(doList ?? container).getByText('isLoading').tagName).toBe('CODE');
    expect(within(dontList ?? container).getAllByRole('listitem')).toHaveLength(1);
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(3);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves out a box without lines', () => {
    render(<UsageAdvice usage={{ dont: ['Un lien déguisé en bouton.'] }} />);

    expect(screen.queryByText('À faire')).toBeNull();
    expect(screen.getByText('À éviter')).toBeInTheDocument();
  });

  it('renders nothing without advice', () => {
    const { container } = render(<UsageAdvice usage={{ do: [], dont: [] }} />);
    expect(container).toBeEmptyDOMElement();

    const { container: empty } = render(<UsageAdvice />);
    expect(empty).toBeEmptyDOMElement();
  });
});
