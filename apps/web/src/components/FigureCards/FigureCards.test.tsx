import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { FigureCards } from './FigureCards';

describe('FigureCards', () => {
  it('shows each figure with its label and its hint, in order', async () => {
    const { container } = render(
      <FigureCards
        figures={[
          { label: 'Brouillons', value: '4', hint: '3 avec une date prévue' },
          { label: 'Comptes connectés', value: '5' },
        ]}
      />,
    );

    const terms = screen.getAllByRole('term');
    expect(terms.map((term) => term.textContent)).toEqual(['Brouillons', 'Comptes connectés']);
    expect(screen.getAllByRole('definition').map((detail) => detail.textContent)).toEqual([
      '4',
      '3 avec une date prévue',
      '5',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves an empty hint out', () => {
    render(<FigureCards figures={[{ label: 'Brouillons', value: '0', hint: '' }]} />);

    expect(screen.getAllByRole('definition')).toHaveLength(1);
  });

  it('renders nothing without figures', () => {
    const { container } = render(<FigureCards />);

    expect(container).toBeEmptyDOMElement();
  });
});
