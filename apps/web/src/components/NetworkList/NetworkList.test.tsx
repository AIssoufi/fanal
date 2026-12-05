import type { Network } from '@fanal/ui';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { NetworkList } from './NetworkList';

describe('NetworkList', () => {
  it('renders nothing without props', () => {
    const { container } = render(<NetworkList />);

    expect(container).toBeEmptyDOMElement();
  });

  it('names each network beside its badge, in their order', async () => {
    const { container } = render(<NetworkList networks={['facebook', 'linkedin', 'x']} />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'fFacebook',
      'inLinkedIn',
      'XX',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows a network named twice once, and leaves an unknown one out', () => {
    const networks = ['x', 'instagram', 'x', 'youtube'] as unknown as Network[];
    render(<NetworkList networks={networks} />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'XX',
      'YTYouTube',
    ]);
  });

  it('renders nothing for networks that are all unknown', () => {
    const { container } = render(<NetworkList networks={['instagram'] as unknown as Network[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('adds its class to the list', () => {
    render(<NetworkList networks={['tiktok']} className="placed" />);

    expect(screen.getByRole('list')).toHaveClass('placed');
  });
});
