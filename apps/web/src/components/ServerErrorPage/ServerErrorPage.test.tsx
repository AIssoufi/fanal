import { act, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { AUTO_RETRY_DELAY_MS } from './constants';
import { ServerErrorPage } from './ServerErrorPage';

describe('ServerErrorPage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('tells that Fanal does not answer, without props and outside any router', () => {
    render(<ServerErrorPage />);

    const main = screen.getByRole('main');
    expect(main).toHaveTextContent('Service indisponible');
    expect(
      within(main).getByRole('heading', { level: 1, name: 'Fanal ne répond pas pour le moment' }),
    ).toBeInTheDocument();
    expect(main).toHaveTextContent(
      'Le problème vient de notre côté, pas de votre connexion. Vos publications programmées sont conservées et partiront dès le retour du service.',
    );
    expect(document.title).toBe('Fanal, service indisponible');
  });

  it('lists what stays safe', () => {
    render(<ServerErrorPage />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Le texte en cours d’écriture est gardé sur cet appareil.',
      'Aucune publication n’a été envoyée en double.',
    ]);
  });

  it('keeps the status empty before the first try', () => {
    render(<ServerErrorPage />);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('reports the failed tries', () => {
    render(<ServerErrorPage failedAttempts={2} />);

    expect(screen.getByRole('status')).toHaveTextContent(
      'Toujours indisponible après 2 essais. Nouvelle tentative automatique dans 30 secondes.',
    );
  });

  it('tries again from the button', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(<ServerErrorPage onRetry={onRetry} />);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('does not throw when the button has no handler', async () => {
    const user = userEvent.setup();
    render(<ServerErrorPage />);

    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('tries again by itself after a failed try', () => {
    vi.useFakeTimers();
    const onRetry = vi.fn();
    render(<ServerErrorPage failedAttempts={1} onRetry={onRetry} />);

    act(() => {
      vi.advanceTimersByTime(AUTO_RETRY_DELAY_MS);
    });

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('gives the reference of the error for the support', () => {
    render(<ServerErrorPage reference="7F3A-21C9" occurredAt={new Date('2026-12-03T12:54:00Z')} />);

    expect(
      screen.getByText('Référence de l’erreur pour le support : 7F3A-21C9 · 3 déc. 2026, 13 h 54'),
    ).toBeInTheDocument();
  });

  it('leaves out the support line without a reference', () => {
    render(<ServerErrorPage occurredAt={new Date('2026-12-03T12:54:00Z')} />);

    expect(screen.queryByText(/Référence de l’erreur/)).toBeNull();
  });

  it('has no axe violation', async () => {
    const { container } = render(
      <ServerErrorPage failedAttempts={1} reference="7F3A-21C9" occurredAt={new Date()} />,
    );

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
