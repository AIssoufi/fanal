import { buttonRecipe } from '@fanal/ui';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { DisconnectZone } from './DisconnectZone';

/** Message of a disconnection that failed. */
const FAILED = 'Le compte n’a pas pu être déconnecté. Réessayez.';

/** Confirmation of the mockup, for the 6 scheduled posts of the Facebook page. */
const MOCKUP_CONSEQUENCE =
  'Les 6 publications programmées sur ce compte repasseront en brouillon. Les statistiques ' +
  'passées sont conservées.';

/**
 * Returns « Déconnecter », which asks for the confirmation.
 *
 * @returns The button.
 */
function disconnectButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Déconnecter' });
}

describe('DisconnectZone', () => {
  it('tells what the Facebook page loses beside « Déconnecter »', async () => {
    const { container } = render(<DisconnectZone network="facebook" scheduled={6} />);

    expect(screen.getByRole('group', { name: 'Déconnecter ce compte' })).toBeInTheDocument();
    expect(disconnectButton()).toHaveAccessibleDescription(
      'Fanal ne pourra plus publier sur cette page.',
    );
    expect(screen.queryByText(MOCKUP_CONSEQUENCE)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Oui, déconnecter' })).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('asks to confirm, with the scheduled posts, and focuses « Garder le compte »', async () => {
    const onDisconnect = vi.fn();
    const { container } = render(
      <DisconnectZone network="facebook" scheduled={6} onDisconnect={onDisconnect} />,
    );

    await userEvent.click(disconnectButton());

    expect(screen.getByText(MOCKUP_CONSEQUENCE)).toBeInTheDocument();
    const keep = screen.getByRole('button', { name: 'Garder le compte' });
    expect(keep).toHaveFocus();
    expect(keep).toHaveAccessibleDescription(MOCKUP_CONSEQUENCE);
    expect(screen.getByRole('button', { name: 'Oui, déconnecter' })).toHaveAccessibleDescription(
      MOCKUP_CONSEQUENCE,
    );
    expect(screen.queryByRole('button', { name: 'Déconnecter' })).toBeNull();
    expect(onDisconnect).not.toHaveBeenCalled();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('opens with the Danger outline button, and confirms with the Danger one', async () => {
    render(<DisconnectZone network="facebook" scheduled={6} />);
    const { danger, dangerOutline, secondary } = buttonRecipe.classNames.variants.variant;

    expect(disconnectButton()).toHaveClass(dangerOutline);
    await userEvent.click(disconnectButton());

    expect(screen.getByRole('button', { name: 'Oui, déconnecter' })).toHaveClass(danger);
    expect(screen.getByRole('button', { name: 'Garder le compte' })).toHaveClass(secondary);
  });

  it('keeps the account, and gives the focus back to « Déconnecter »', async () => {
    const onDisconnect = vi.fn();
    render(<DisconnectZone network="facebook" scheduled={6} onDisconnect={onDisconnect} />);

    await userEvent.click(disconnectButton());
    await userEvent.click(screen.getByRole('button', { name: 'Garder le compte' }));

    expect(disconnectButton()).toHaveFocus();
    expect(screen.queryByText(MOCKUP_CONSEQUENCE)).toBeNull();
    expect(onDisconnect).not.toHaveBeenCalled();
  });

  it('disconnects on « Oui, déconnecter »', async () => {
    const onDisconnect = vi.fn();
    render(<DisconnectZone network="facebook" scheduled={6} onDisconnect={onDisconnect} />);

    await userEvent.click(disconnectButton());
    await userEvent.click(screen.getByRole('button', { name: 'Oui, déconnecter' }));

    expect(onDisconnect).toHaveBeenCalledOnce();
  });

  it('lets nothing be chosen while the disconnection is on its way', async () => {
    const { rerender } = render(<DisconnectZone network="facebook" scheduled={6} />);
    await userEvent.click(disconnectButton());

    rerender(<DisconnectZone network="facebook" scheduled={6} isDisconnecting />);

    expect(screen.getByRole('button', { name: 'Oui, déconnecter' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Garder le compte' })).toBeDisabled();
  });

  it('tells a failure, focuses « Oui, déconnecter », and hides it once kept', async () => {
    const onDisconnect = vi.fn();
    const { rerender } = render(
      <DisconnectZone network="facebook" scheduled={6} onDisconnect={onDisconnect} />,
    );
    await userEvent.click(disconnectButton());
    await userEvent.click(screen.getByRole('button', { name: 'Oui, déconnecter' }));
    rerender(
      <DisconnectZone
        network="facebook"
        scheduled={6}
        isDisconnecting
        onDisconnect={onDisconnect}
      />,
    );
    // A browser takes the focus away from a button once it is disabled; jsdom does not.
    act(() => {
      screen.getByRole('button', { name: 'Oui, déconnecter' }).blur();
    });

    rerender(
      <DisconnectZone
        network="facebook"
        scheduled={6}
        error={FAILED}
        onDisconnect={onDisconnect}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(FAILED);
    expect(screen.getByRole('button', { name: 'Oui, déconnecter' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Garder le compte' }));
    await userEvent.click(disconnectButton());

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    [0, 'Aucune publication n’est programmée sur ce compte.'],
    [1, 'La publication programmée sur ce compte repassera en brouillon.'],
    [undefined, 'Les publications programmées sur ce compte repasseront en brouillon.'],
  ])('tells %s scheduled posts', async (scheduled, start) => {
    render(<DisconnectZone network="linkedin" scheduled={scheduled} />);

    await userEvent.click(disconnectButton());

    expect(
      screen.getByText(`${start} Les statistiques passées sont conservées.`),
    ).toBeInTheDocument();
  });

  it.each([
    ['youtube', 'Fanal ne pourra plus publier sur cette chaîne.'],
    ['x', 'Fanal ne pourra plus publier sur ce compte.'],
    ['mastodon', 'Fanal ne pourra plus publier sur ce compte.'],
  ])('names a %s account in the warning', (network, warning) => {
    render(<DisconnectZone network={network} />);

    expect(disconnectButton()).toHaveAccessibleDescription(warning);
  });

  it('offers nothing while disabled', () => {
    render(<DisconnectZone network="facebook" disabled />);

    expect(disconnectButton()).toBeDisabled();
  });

  it('renders without props, and asks without breaking', async () => {
    render(<DisconnectZone />);

    expect(disconnectButton()).toHaveAccessibleDescription(
      'Fanal ne pourra plus publier sur ce compte.',
    );
    await userEvent.click(disconnectButton());
    await userEvent.click(screen.getByRole('button', { name: 'Oui, déconnecter' }));

    expect(screen.queryByRole('alert')).toBeNull();
  });
});
