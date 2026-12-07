import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import type { VariantColumnCount } from '../types';
import { VariantGrid } from './VariantGrid';
import * as styles from './VariantGrid.css';

/** Two stories of Button. */
const VARIANTS = [
  { id: 'primary', name: 'Principal', story: <button type="button">Programmer</button> },
  { id: 'ghost', name: 'Discret', story: <button type="button">Retirer</button> },
];

describe('VariantGrid', () => {
  it('shows each story with its name, in four columns by default', async () => {
    const { container } = render(<VariantGrid variants={VARIANTS} />);

    const items = screen.getAllByRole('listitem');
    expect(items.map(({ textContent }) => textContent)).toEqual([
      'ProgrammerPrincipal',
      'RetirerDiscret',
    ]);
    expect(screen.getByRole('list')).toHaveClass(styles.grid[4]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('takes the number of columns asked, or four for an unknown one', () => {
    const { rerender } = render(<VariantGrid variants={VARIANTS} columns={2} />);
    expect(screen.getByRole('list')).toHaveClass(styles.grid[2]);

    rerender(<VariantGrid variants={VARIANTS} columns={7 as VariantColumnCount} />);
    expect(screen.getByRole('list')).toHaveClass(styles.grid[4]);
  });

  it('renders nothing without stories', () => {
    const { container } = render(<VariantGrid />);

    expect(container).toBeEmptyDOMElement();
  });
});
