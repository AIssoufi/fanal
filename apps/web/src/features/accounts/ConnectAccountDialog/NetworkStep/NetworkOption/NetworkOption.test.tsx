import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { NetworkOption } from './NetworkOption';

describe('NetworkOption', () => {
  it('names the network and the kind of account, and picks it', async () => {
    const onSelect = vi.fn();
    const { container } = render(<NetworkOption network="youtube" onSelect={onSelect} />);

    const option = screen.getByRole('button', { name: 'YouTube Chaîne', pressed: false });
    await userEvent.click(option);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('youtube');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('is pressed once picked', () => {
    render(<NetworkOption network="linkedin" pressed />);

    expect(
      screen.getByRole('button', { name: 'LinkedIn Page entreprise ou profil', pressed: true }),
    ).toBeInTheDocument();
  });

  it('can be pressed without a callback', async () => {
    render(<NetworkOption network="x" />);

    await userEvent.click(screen.getByRole('button', { name: 'X Compte' }));

    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it.each([undefined, '', 'myspace', 'Facebook'])('renders nothing for %j', (network) => {
    const { container } = render(<NetworkOption network={network} />);

    expect(container).toBeEmptyDOMElement();
  });
});
