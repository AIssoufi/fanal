import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../../../../../api/session/store';
import { server } from '../../../../../../../mocks/server';
import { apiUrl } from '../../../../../../../mocks/utils';
import { showPage } from '../../../../../../../test/pageShow';
import { renderWithRouter } from '../../../../../../../test/router';
import { openGoogleSignUpTestSession } from '../../../../../../../test/session';
import * as navigation from '../../../../../../../utils/navigation';
import { useGoogleProof } from './useGoogleProof';

vi.mock('../../../../../../../utils/navigation', async (importOriginal) => {
  const actual = await importOriginal<typeof navigation>();
  return { ...actual, followAuthorization: vi.fn(actual.followAuthorization) };
});

/** Page of Google, as the API answers it. */
const GOOGLE_PAGE = 'https://accounts.google.com/o/oauth2/v2/auth?client_id=fanal&state=abc';

/** Props of {@link ProofButtons}. */
interface ProofButtonsProps {
  /** Runs when the proof cannot start. */
  onRefused: (error: unknown) => void;
}

/** Buttons that start the proof, once or twice in the same click, and give it up. */
function ProofButtons({ onRefused }: ProofButtonsProps) {
  const { start, cancel, isStarting } = useGoogleProof({ onRefused });
  return (
    <>
      <button type="button" aria-busy={isStarting} onClick={() => void start()}>
        Continuer
      </button>
      <button
        type="button"
        onClick={() => {
          void start();
          void start();
        }}
      >
        Deux fois
      </button>
      <button type="button" onClick={cancel}>
        Annuler
      </button>
    </>
  );
}

/**
 * Renders the buttons on the profile of Jade Morel, who has no password.
 *
 * @returns The render result with the router, and the spy of the refusals.
 */
async function renderButtons() {
  await openGoogleSignUpTestSession();
  const onRefused = vi.fn();
  const view = await renderWithRouter({
    ui: <ProofButtons onRefused={onRefused} />,
    path: '/profil',
  });
  return { ...view, onRefused };
}

/**
 * Tells whether a proof is starting.
 *
 * @returns The value of `aria-busy`.
 */
function isBusy() {
  return screen.getByRole('button', { name: 'Continuer' }).getAttribute('aria-busy');
}

/**
 * Makes the API answer the page of Google only when the test says so.
 *
 * @returns The number of starts received, and what lets them answer.
 */
function holdStarts() {
  const held = { count: 0, answer: (): void => undefined };
  const gate = new Promise<void>((resolve) => {
    held.answer = resolve;
  });
  server.use(
    http.post(apiUrl('/me/deletion/google'), async () => {
      held.count += 1;
      await gate;
      return HttpResponse.json({ authorize_url: GOOGLE_PAGE });
    }),
  );
  return held;
}

beforeEach(() => {
  vi.mocked(navigation.followAuthorization).mockClear();
});

describe('useGoogleProof', () => {
  it('comes back to the profile with the outcome of the mocks, still signed in', async () => {
    const { router, onRefused } = await renderButtons();
    const { session } = sessionStore.getState();
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));

    await waitFor(() => {
      expect(router.state.location.href).toBe('/profil?suppression=confirme');
    });
    expect(isBusy()).toBe('false');
    expect(session).not.toBeNull();
    expect(sessionStore.getState().session).toBe(session);
    expect(onRefused).not.toHaveBeenCalled();
  });

  it('leaves for the page of Google once, however many clicks', async () => {
    vi.mocked(navigation.followAuthorization).mockImplementation(() => undefined);
    const held = holdStarts();
    await renderButtons();
    await userEvent.click(screen.getByRole('button', { name: 'Deux fois' }));

    expect(isBusy()).toBe('true');
    held.answer();
    await waitFor(() => {
      expect(navigation.followAuthorization).toHaveBeenCalledOnce();
    });
    expect(navigation.followAuthorization).toHaveBeenCalledWith(
      expect.objectContaining({ url: GOOGLE_PAGE }),
    );
    expect(held.count).toBe(1);
    // The browser is leaving: the button waits until it does.
    expect(isBusy()).toBe('true');
  });

  it('starts again when the browser comes back to the page it kept', async () => {
    vi.mocked(navigation.followAuthorization).mockImplementation(() => undefined);
    const held = holdStarts();
    held.answer();
    await renderButtons();
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    await waitFor(() => {
      expect(navigation.followAuthorization).toHaveBeenCalledOnce();
    });
    showPage({ persisted: true });

    await waitFor(() => {
      expect(isBusy()).toBe('false');
    });
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    await waitFor(() => {
      expect(navigation.followAuthorization).toHaveBeenCalledTimes(2);
    });
  });

  it('goes nowhere once given up', async () => {
    const held = holdStarts();
    const { onRefused } = await renderButtons();
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(isBusy()).toBe('false');
    const answered = new Promise((resolve) => {
      server.events.on('response:mocked', resolve);
    });
    held.answer();
    await answered;
    await new Promise((resolve) => {
      setTimeout(resolve);
    });
    expect(navigation.followAuthorization).not.toHaveBeenCalled();
    expect(onRefused).not.toHaveBeenCalled();
  });

  it.each([
    {
      name: 'a refusal of the API',
      answer: () => HttpResponse.json({ status: 503 }, { status: 503 }),
    },
    { name: 'a lost network', answer: () => HttpResponse.error() },
  ])('hands over $name, then may start again', async ({ answer }) => {
    server.use(http.post(apiUrl('/me/deletion/google'), answer));
    const { onRefused } = await renderButtons();
    await userEvent.click(screen.getByRole('button', { name: 'Continuer' }));

    await waitFor(() => {
      expect(onRefused).toHaveBeenCalledOnce();
    });
    expect(onRefused).toHaveBeenCalledWith(expect.any(Error));
    expect(isBusy()).toBe('false');
    expect(navigation.followAuthorization).not.toHaveBeenCalled();
  });
});
