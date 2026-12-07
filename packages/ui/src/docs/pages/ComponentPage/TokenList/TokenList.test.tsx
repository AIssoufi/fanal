import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { TokenList } from './TokenList';

describe('TokenList', () => {
  it('shows each token, after a dot of its light color for a color', async () => {
    const { container } = render(<TokenList tokens={['accent', 'control-lg']} />);

    const items = screen.getAllByRole('listitem');
    expect(items.map(({ textContent }) => textContent)).toEqual(['accent', 'control-lg']);
    const dot = items[0]?.querySelector('span');
    expect(dot).toHaveAttribute('aria-hidden', 'true');
    expect(dot).toHaveStyle({ background: '#0F6B60' });
    expect(items[1]?.querySelector('span')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows an unknown token without dot', () => {
    render(<TokenList tokens={['inconnu']} />);

    expect(screen.getByRole('listitem').querySelector('span')).toBeNull();
  });

  it('renders nothing without tokens', () => {
    const { container } = render(<TokenList />);

    expect(container).toBeEmptyDOMElement();
  });
});
