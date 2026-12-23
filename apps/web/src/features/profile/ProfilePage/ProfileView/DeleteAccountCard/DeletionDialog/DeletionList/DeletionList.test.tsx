import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DeletionList } from './DeletionList';

describe('DeletionList', () => {
  it('lists its lines under its heading', () => {
    render(<DeletionList title="Ce qui reste" lines={['Vos brouillons', 'Vos statistiques']} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Ce qui reste' })).toBeInTheDocument();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Vos brouillons', 'Vos statistiques']);
  });

  it('shows nothing, heading included, without lines', () => {
    const { container } = render(<DeletionList title="Ce qui reste" lines={[]} />);

    expect(container).toBeEmptyDOMElement();
  });
});
