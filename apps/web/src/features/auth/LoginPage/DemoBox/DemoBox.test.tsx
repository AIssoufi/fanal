import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { sessionStore } from '../../../../api/session/store';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { findAxeViolations } from '../../../../test/axe';
import { createQueryWrapper } from '../../../../test/query';
import { DemoBox, type DemoBoxProps } from './DemoBox';

/** Sentence of the box, from the Login mockup. */
const DESCRIPTION =
  'Entrez dans l’espace Maison Lumen avec le compte de démonstration. Il est partagé entre les visiteurs et revient à zéro chaque nuit.';

/**
 * Renders the box inside a data layer.
 *
 * @param props Props of the box.
 * @returns What `render` gives.
 */
function renderBox(props: DemoBoxProps = {}) {
  return render(<DemoBox {...props} />, { wrapper: createQueryWrapper() });
}

/**
 * Makes `POST /auth/demo` wait until the test lets it go, then answer as the mocks do.
 *
 * @returns Lets the request go.
 */
function holdDemoRequest(): () => void {
  let release: () => void = () => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  server.use(
    http.post(apiUrl('/auth/demo'), async () => {
      await released;
      return undefined;
    }),
  );
  return release;
}

describe('DemoBox', () => {
  it('shows the texts of the Login mockup without props, without violation', async () => {
    const { container } = renderBox();

    expect(screen.getByRole('region', { name: 'Découvrir sans compte' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Découvrir sans compte' }),
    ).toBeInTheDocument();
    expect(screen.getByText(DESCRIPTION)).toBeInTheDocument();
    const button = screen.getByRole('button', { name: 'Essayer la démo' });
    expect(button).not.toHaveAttribute('aria-busy');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('opens the demo session, then calls onOpened', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    renderBox({ onOpened });

    await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));

    await waitFor(() => {
      expect(onOpened).toHaveBeenCalledOnce();
    });
    expect(sessionStore.getState().session?.user.name).toBe('Visiteur Démo');
  });

  it('says the demo is opening on a grey busy button, which ignores clicks', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    const release = holdDemoRequest();
    const { container } = renderBox({ onOpened });

    await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));

    const button = await screen.findByRole('button', { name: 'Ouverture de la démo…' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(await findAxeViolations(container)).toEqual([]);
    await user.click(button);
    release();
    await waitFor(() => {
      expect(onOpened).toHaveBeenCalledOnce();
    });
  });

  it.each([
    {
      reason: 'a demo without data',
      answer: () =>
        HttpResponse.json(
          { type: 'https://fanal.issoufi.fr/problems/demo-unavailable', status: 503 },
          { status: 503 },
        ),
      role: 'status',
      message: 'La démo n’est pas prête pour le moment. Réessayez dans quelques minutes.',
    },
    {
      reason: 'too many demos',
      answer: () => new HttpResponse(null, { status: 429, headers: { 'Retry-After': '3600' } }),
      role: 'alert',
      message: 'Trop de démos ouvertes depuis cette connexion. Réessayez dans une heure.',
    },
    {
      reason: 'a failing API',
      answer: () => new HttpResponse(null, { status: 500 }),
      role: 'alert',
      message: 'La démo ne répond pas pour le moment. Réessayez dans un instant.',
    },
    {
      reason: 'a lost network',
      answer: () => HttpResponse.error(),
      role: 'alert',
      message: 'La démo ne répond pas pour le moment. Réessayez dans un instant.',
    },
  ] as const)(
    'tells $reason inside the box, and the button works again',
    async ({ answer, role, message }) => {
      server.use(http.post(apiUrl('/auth/demo'), answer));
      const user = userEvent.setup();
      const onOpened = vi.fn();
      const { container } = renderBox({ onOpened });

      await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));

      const callout = await screen.findByRole(role);
      expect(callout).toHaveTextContent(message);
      expect(screen.getByRole('region', { name: 'Découvrir sans compte' })).toContainElement(
        callout,
      );
      const button = screen.getByRole('button', { name: 'Essayer la démo' });
      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).not.toHaveAttribute('aria-disabled');
      expect(onOpened).not.toHaveBeenCalled();
      expect(await findAxeViolations(container)).toEqual([]);
    },
  );

  it('hides the error while it tries again, then opens the demo', async () => {
    server.use(http.post(apiUrl('/auth/demo'), () => HttpResponse.error()));
    const user = userEvent.setup();
    const onOpened = vi.fn();
    renderBox({ onOpened });
    await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));
    await screen.findByRole('alert');
    server.resetHandlers();
    const release = holdDemoRequest();

    await user.click(screen.getByRole('button', { name: 'Essayer la démo' }));

    await screen.findByRole('button', { name: 'Ouverture de la démo…' });
    expect(screen.queryByRole('alert')).toBeNull();
    release();
    await waitFor(() => {
      expect(onOpened).toHaveBeenCalledOnce();
    });
  });
});
