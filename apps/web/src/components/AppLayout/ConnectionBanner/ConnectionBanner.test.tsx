import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { server } from '../../../mocks/server';
import { apiUrl } from '../../../mocks/utils';
import { findAxeViolations } from '../../../test/axe';
import { setNetwork } from '../../../test/network';
import { createQueryWrapper, createTestQueryClient, startChange } from '../../../test/query';
import { ConnectionBanner } from './ConnectionBanner';
import { RECONNECTED_NOTICE_DURATION_MS } from './constants';

/** Message of the lost connection banner. */
const OFFLINE_TEXT =
  'Connexion perdue. Vos modifications restent sur cet appareil et partiront au retour du réseau.';

/**
 * Renders the banner inside a data layer of its own.
 *
 * @returns The render result and the query client.
 */
function renderBanner() {
  const queryClient = createTestQueryClient();
  const view = render(<ConnectionBanner />, { wrapper: createQueryWrapper(queryClient) });
  return { queryClient, ...view };
}

describe('ConnectionBanner', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows nothing while online', () => {
    const { container } = renderBanner();

    expect(container).toBeEmptyDOMElement();
  });

  it('reports the lost connection, with a new try', () => {
    renderBanner();

    setNetwork(false);

    expect(screen.getByRole('status')).toHaveTextContent(OFFLINE_TEXT);
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });

  it('tells the network is back, then goes away', () => {
    vi.useFakeTimers();
    const { container } = renderBanner();
    setNetwork(false);

    setNetwork(true);
    expect(screen.getByRole('status')).toHaveTextContent(/^De nouveau en ligne\.$/);

    act(() => {
      vi.advanceTimersByTime(RECONNECTED_NOTICE_DURATION_MS);
    });
    expect(container).toBeEmptyDOMElement();
  });

  it('counts the changes sent once the network is back', async () => {
    const { queryClient } = renderBanner();
    setNetwork(false);
    const changes = [startChange({ queryClient }), startChange({ queryClient })];

    setNetwork(true);
    await act(async () => {
      await Promise.all(changes);
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'De nouveau en ligne. 2 modifications synchronisées.',
    );
  });

  it('counts a single change sent in the singular', async () => {
    const { queryClient } = renderBanner();
    setNetwork(false);
    const change = startChange({ queryClient });

    setNetwork(true);
    await act(async () => {
      await change;
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'De nouveau en ligne. 1 modification synchronisée.',
    );
  });

  it('sends the paused changes when a new try reaches the API', async () => {
    const user = userEvent.setup();
    const { queryClient } = renderBanner();
    setNetwork(false);
    const change = startChange({ queryClient });

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    await act(async () => {
      await change;
    });

    expect(screen.getByRole('status')).toHaveTextContent(
      'De nouveau en ligne. 1 modification synchronisée.',
    );
  });

  it('stays when a new try cannot reach the API', async () => {
    const user = userEvent.setup();
    const healthCheck = vi.fn(() => HttpResponse.error());
    server.use(http.get(apiUrl('/health'), healthCheck));
    renderBanner();
    setNetwork(false);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(healthCheck).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toHaveTextContent(OFFLINE_TEXT);
  });

  it('has no axe violation while offline', async () => {
    const { container } = render(
      <main>
        <ConnectionBanner />
      </main>,
      { wrapper: createQueryWrapper() },
    );
    setNetwork(false);

    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('has no axe violation once the network is back', async () => {
    const { container } = render(
      <main>
        <ConnectionBanner />
      </main>,
      { wrapper: createQueryWrapper() },
    );
    setNetwork(false);
    setNetwork(true);

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
