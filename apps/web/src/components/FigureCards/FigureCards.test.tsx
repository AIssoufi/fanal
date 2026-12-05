import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  belowDesktopOnly,
  hiddenOnPhone,
  visuallyHiddenBelowDesktop,
} from '../../styles/visibility.css';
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

  it('gives a figure its shorter label and line for the narrow screens', () => {
    render(
      <FigureCards
        figures={[
          {
            label: 'Programmées en décembre',
            value: '8',
            hint: '',
            compactLabel: 'Programmées',
            compactHint: 'en décembre',
          },
        ]}
      />,
    );

    const [term] = screen.getAllByRole('term');
    expect(term?.querySelector(`.${visuallyHiddenBelowDesktop}`)).toHaveTextContent(
      'Programmées en décembre',
    );
    expect(term?.querySelector(`.${belowDesktopOnly}`)).toHaveTextContent('Programmées');
    const [, hint] = screen.getAllByRole('definition');
    expect(hint).toHaveTextContent(/^en décembre$/);
    expect(hint?.querySelector(`.${belowDesktopOnly}`)).not.toHaveAttribute('aria-hidden');
  });

  it('leaves a figure out on a phone when it asks so', () => {
    render(
      <FigureCards
        figures={[
          { label: 'Brouillons', value: '4' },
          { label: 'Comptes connectés', value: '5', isHiddenOnPhone: true },
        ]}
      />,
    );

    const [drafts, accounts] = screen.getAllByRole('term').map((term) => term.parentElement);
    expect(drafts).not.toHaveClass(hiddenOnPhone);
    expect(accounts).toHaveClass(hiddenOnPhone);
  });

  it('takes the class it is given beside its own', () => {
    render(<FigureCards figures={[{ label: 'Brouillons', value: '4' }]} className="figures" />);

    const grid = screen.getByRole('term').closest('dl');
    expect(grid).toHaveClass('figures');
    expect(grid?.classList.length).toBe(2);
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
