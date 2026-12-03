import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { trackError } from '../../monitoring/errorTracking';
import { AppErrorBoundary } from './AppErrorBoundary';
import { RECOVERY_CONFIRMATION_DELAY_MS } from './constants';

vi.mock('../../monitoring/errorTracking', () => ({ trackError: vi.fn() }));

/** Whether {@link FlakyPage} breaks when it renders. */
let isBroken = false;

/** Page that breaks while {@link isBroken} is true. */
function FlakyPage() {
  if (isBroken) {
    throw new Error('Page cassée');
  }
  return <h1>Brouillons</h1>;
}

/** Status line of the server error page. */
function retryStatus() {
  return screen.getByRole('status');
}

/** Presses "Réessayer" and lets the try run, without waiting on real timers. */
async function clickRetry(): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    await Promise.resolve();
  });
}

describe('AppErrorBoundary', () => {
  beforeEach(() => {
    isBroken = false;
    vi.mocked(trackError).mockClear();
    // React and the boundary log each caught error; keep the test output readable.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders nothing without props', () => {
    const { container } = render(<AppErrorBoundary />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders the app while nothing breaks', () => {
    render(
      <AppErrorBoundary>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    expect(screen.getByRole('heading', { name: 'Brouillons' })).toBeInTheDocument();
  });

  it('shows the server error page with a reference when the app breaks', () => {
    isBroken = true;
    render(
      <AppErrorBoundary>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    expect(
      screen.getByRole('heading', { name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
    expect(retryStatus()).toBeEmptyDOMElement();
    expect(
      screen.getByText(/^Référence de l’erreur pour le support : [0-9A-F]{4}-[0-9A-F]{4} · /),
    ).toBeInTheDocument();
  });

  it('logs the error with the reference shown to the user', () => {
    isBroken = true;
    render(
      <AppErrorBoundary>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    const reference = /[0-9A-F]{4}-[0-9A-F]{4}/.exec(
      screen.getByText(/Référence de l’erreur/).textContent,
    )?.[0];
    expect(console.error).toHaveBeenCalledWith(
      `Fanal error ${String(reference)}`,
      new Error('Page cassée'),
    );
  });

  it('sends the error to Sentry with the reference shown to the user', () => {
    isBroken = true;
    render(
      <AppErrorBoundary>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    const reference = /[0-9A-F]{4}-[0-9A-F]{4}/.exec(
      screen.getByText(/Référence de l’erreur/).textContent,
    )?.[0];
    expect(reference).toBeDefined();
    expect(trackError).toHaveBeenCalledExactlyOnceWith({
      error: new Error('Page cassée'),
      reference,
    });
  });

  it('sends nothing to Sentry while nothing breaks', () => {
    render(
      <AppErrorBoundary>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    expect(trackError).not.toHaveBeenCalled();
  });

  it('renders the app again when a try works', async () => {
    const user = userEvent.setup();
    isBroken = true;
    render(
      <AppErrorBoundary>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    isBroken = false;
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('heading', { name: 'Brouillons' })).toBeInTheDocument();
  });

  it('counts the tries that fail', async () => {
    const user = userEvent.setup();
    isBroken = true;
    render(
      <AppErrorBoundary>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(/après 1 essai\./)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(/après 2 essais\./)).toBeInTheDocument();
  });

  it('prepares the try before rendering the app again', async () => {
    const user = userEvent.setup();
    isBroken = true;
    const onRetry = vi.fn(() => {
      isBroken = false;
    });
    render(
      <AppErrorBoundary onRetry={onRetry}>
        <FlakyPage />
      </AppErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByRole('heading', { name: 'Brouillons' })).toBeInTheDocument();
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('still tries, and logs why, when preparing the try fails', async () => {
    const user = userEvent.setup();
    isBroken = true;
    const failure = new Error('Réseau coupé');
    render(
      <AppErrorBoundary
        onRetry={() => {
          throw failure;
        }}
      >
        <FlakyPage />
      </AppErrorBoundary>,
    );

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await screen.findByText(/après 1 essai\./)).toBeInTheDocument();
    expect(console.error).toHaveBeenCalledWith('Fanal retry could not be prepared', failure);
  });

  describe('after a try that renders the app again', () => {
    /** Re-renders the boundary with a new page, which breaks while {@link isBroken} is true. */
    let renderNextPage: () => void;

    beforeEach(async () => {
      vi.useFakeTimers();
      isBroken = true;
      const { rerender } = render(
        <AppErrorBoundary>
          <FlakyPage />
        </AppErrorBoundary>,
      );
      renderNextPage = () => {
        rerender(
          <AppErrorBoundary>
            <FlakyPage key="next" />
          </AppErrorBoundary>,
        );
      };
      await clickRetry();
      isBroken = false;
      await clickRetry();
      expect(screen.getByRole('heading', { name: 'Brouillons' })).toBeInTheDocument();
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('counts an error that comes soon after as a failed try of the same outage', () => {
      act(() => {
        vi.advanceTimersByTime(RECOVERY_CONFIRMATION_DELAY_MS - 1);
      });
      isBroken = true;
      renderNextPage();

      expect(retryStatus()).toHaveTextContent('Toujours indisponible après 2 essais.');
    });

    it('starts counting again for an error once the app has run long enough', () => {
      act(() => {
        vi.advanceTimersByTime(RECOVERY_CONFIRMATION_DELAY_MS);
      });
      isBroken = true;
      renderNextPage();

      expect(
        screen.getByRole('heading', { name: 'Fanal ne répond pas pour le moment' }),
      ).toBeInTheDocument();
      expect(retryStatus()).toBeEmptyDOMElement();
    });

    it('stops waiting for the recovery once unmounted', () => {
      const clearTimer = vi.spyOn(globalThis, 'clearTimeout');

      cleanup();

      expect(clearTimer).toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
