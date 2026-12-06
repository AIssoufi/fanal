import { buttonRecipe } from '@fanal/ui';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { SessionCard } from './SessionCard';

/** A winter day of the mockups. */
const NOW = new Date('2026-12-04T10:00:00Z');

describe('SessionCard', () => {
  it('renders the title and the button without any prop', async () => {
    const user = userEvent.setup();
    render(<SessionCard />);

    expect(screen.getByRole('heading', { level: 2, name: 'Session' })).toBeInTheDocument();
    expect(screen.queryByText(/Session ouverte/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));
  });

  it('tells since when the session is open, in the time zone of the user', () => {
    render(<SessionCard startedAt="2026-11-30T23:30:00Z" timeZone="Europe/Paris" now={NOW} />);

    expect(
      screen.getByText('Session ouverte sur cet ordinateur depuis le 1er décembre.'),
    ).toBeInTheDocument();
  });

  it('leaves the line out when the API does not know the session', () => {
    render(<SessionCard startedAt={null} now={NOW} />);

    expect(screen.queryByText(/Session ouverte/)).toBeNull();
  });

  it('tells Visiteur Démo since when they are in the demo, and leaves it from its button', async () => {
    const user = userEvent.setup();
    const onLogOut = vi.fn();
    render(
      <SessionCard
        isDemo
        startedAt="2026-12-04T08:32:00Z"
        timeZone="Europe/Paris"
        now={NOW}
        onLogOut={onLogOut}
      />,
    );

    expect(
      screen.getByText(
        'Dans la démo depuis 09 h 32. La remise à zéro de cette nuit fermera la session.',
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Se déconnecter' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Quitter la démo' }));
    expect(onLogOut).toHaveBeenCalledTimes(1);
  });

  it('keeps the end of the line of the demo without a start', () => {
    render(<SessionCard isDemo startedAt={null} now={NOW} />);

    expect(
      screen.getByText('La remise à zéro de cette nuit fermera la session.'),
    ).toBeInTheDocument();
  });

  it('signs out from its button', async () => {
    const user = userEvent.setup();
    const onLogOut = vi.fn();
    render(<SessionCard onLogOut={onLogOut} />);

    await user.click(screen.getByRole('button', { name: 'Se déconnecter' }));

    expect(onLogOut).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Se déconnecter', false],
    ['Quitter la démo', true],
  ])('draws « %s » as the Danger outline button of the kit', (name, isDemo) => {
    render(<SessionCard isDemo={isDemo} />);

    expect(screen.getByRole('button', { name })).toHaveClass(
      buttonRecipe.classNames.variants.variant.dangerOutline,
    );
  });

  it('disables the button while a sign-out is on its way', () => {
    render(<SessionCard onLogOut={vi.fn()} isLoggingOut />);

    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDisabled();
  });

  it('has no axe violation', async () => {
    const { container } = render(<SessionCard startedAt="2026-12-01T08:15:00Z" now={NOW} />);

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
