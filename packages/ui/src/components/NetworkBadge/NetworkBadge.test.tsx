import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { type Network, NETWORK_IDS, NETWORKS } from '../../constants/networks';
import { NETWORK_BADGE_SIZES } from './constants';
import { NetworkBadge } from './NetworkBadge';
import { networkBadgeRecipe } from './NetworkBadge.css';
import type { NetworkBadgeSize } from './types';

describe('NetworkBadge', () => {
  it('renders nothing without a network', () => {
    const { container } = render(<NetworkBadge />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each(['instagram', '', 'toString'])(
    'renders nothing for the unknown network %j',
    (network) => {
      const { container } = render(<NetworkBadge network={network as Network} />);

      expect(container).toBeEmptyDOMElement();
    },
  );

  it.each(NETWORK_IDS)(
    'draws the abbreviation of %s, hidden from assistive technologies',
    (network) => {
      const { container } = render(<NetworkBadge network={network} />);

      const badge = container.firstElementChild;
      expect(badge).toHaveTextContent(NETWORKS[network].abbreviation);
      expect(badge).toHaveAttribute('aria-hidden', 'true');
      expect(badge).toHaveClass(networkBadgeRecipe.classNames.variants.network[network]);
      expect(screen.queryByRole('img')).toBeNull();
    },
  );

  it('names the network and shows it as a tooltip when labelled', () => {
    render(<NetworkBadge network="linkedin" size="xs" labelled />);

    const badge = screen.getByRole('img', { name: 'LinkedIn' });
    expect(badge).toHaveAttribute('title', 'LinkedIn');
    expect(badge).not.toHaveAttribute('aria-hidden');
  });

  it.each(NETWORK_BADGE_SIZES)('applies the class of the "%s" size', (size) => {
    const { container } = render(<NetworkBadge network="x" size={size} />);

    expect(container.firstElementChild).toHaveClass(
      networkBadgeRecipe.classNames.variants.size[size],
    );
  });

  it('keeps the medium size of the base for an unknown size', () => {
    const { container } = render(<NetworkBadge network="x" size={'xl' as NetworkBadgeSize} />);

    const badge = container.firstElementChild;
    expect(badge).toHaveClass(networkBadgeRecipe.classNames.base);
    expect(badge).not.toHaveClass(networkBadgeRecipe.classNames.variants.size.xs);
  });

  it('adds the class it is given', () => {
    const { container } = render(<NetworkBadge network="tiktok" className="custom" />);

    expect(container.firstElementChild).toHaveClass('custom');
  });
});
