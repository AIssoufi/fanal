import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { setNetwork } from '../../../test/network';
import { ConnectionBanner } from './ConnectionBanner';
import { RECONNECTED_NOTICE_DURATION_MS } from './constants';

describe('ConnectionBanner', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows nothing while online', () => {
    const { container } = render(<ConnectionBanner />);

    expect(container).toBeEmptyDOMElement();
  });

  it('reports the lost connection', () => {
    render(<ConnectionBanner />);

    setNetwork(false);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Connexion perdue. Vos modifications restent sur cet appareil et partiront au retour du réseau.',
    );
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('tells the network is back, then goes away', () => {
    const { container } = render(<ConnectionBanner />);
    setNetwork(false);

    setNetwork(true);
    expect(screen.getByRole('status')).toHaveTextContent('De nouveau en ligne.');

    act(() => {
      vi.advanceTimersByTime(RECONNECTED_NOTICE_DURATION_MS);
    });
    expect(container).toBeEmptyDOMElement();
  });

  it('has no axe violation while offline', async () => {
    vi.useRealTimers();
    const { container } = render(
      <main>
        <ConnectionBanner />
      </main>,
    );
    setNetwork(false);

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
