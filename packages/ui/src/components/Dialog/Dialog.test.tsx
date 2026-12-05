import { fireEvent, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Icon } from '../Icon/Icon';
import { NetworkBadge } from '../NetworkBadge/NetworkBadge';
import { DIALOG_SIZES } from './constants';
import { Dialog, type DialogProps } from './Dialog';
import { dialogRecipe, headTextRecipe, iconRecipe } from './Dialog.css';

/** Fires the `cancel` event that browsers send on Escape, and tells whether it was prevented. */
function pressEscape(dialog: HTMLElement): boolean {
  const cancelEvent = new Event('cancel', { cancelable: true });
  fireEvent(dialog, cancelEvent);
  return cancelEvent.defaultPrevented;
}

describe('Dialog', () => {
  it('renders a closed dialog when its props are missing', () => {
    const { container } = render(<Dialog {...({} as DialogProps)} />);

    expect(container.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('opens as a dialog named by its title and described by its description', () => {
    render(<Dialog open title="Inviter un membre" description="Espace de travail Maison Lumen" />);

    const dialog = screen.getByRole('dialog', { name: 'Inviter un membre' });
    expect(dialog).toHaveAttribute('open');
    expect(dialog).toHaveAccessibleDescription('Espace de travail Maison Lumen');
    expect(screen.getByRole('heading', { level: 2, name: 'Inviter un membre' })).toBeVisible();
  });

  it('focuses its title as it opens, with focusTitle', () => {
    render(
      <Dialog
        open
        alert
        focusTitle
        title="La démo a été remise à zéro"
        actions={<button type="button">Rouvrir la démo</button>}
      />,
    );

    const title = screen.getByRole('heading', { name: 'La démo a été remise à zéro' });
    expect(title).toHaveFocus();
    expect(title).toHaveAttribute('tabindex', '-1');
  });

  it('leaves its title out of the focus order without focusTitle', () => {
    render(<Dialog open title="Inviter un membre" />);

    const title = screen.getByRole('heading', { name: 'Inviter un membre' });
    expect(title).not.toHaveFocus();
    expect(title).not.toHaveAttribute('tabindex');
  });

  it('does not focus the title of a closed dialog', () => {
    render(<Dialog focusTitle title="La démo a été remise à zéro" />);

    expect(document.body).toHaveFocus();
  });

  it('shows its content and its actions', () => {
    render(
      <Dialog open title="Inviter un membre" actions={<button type="button">Annuler</button>}>
        <p>Rôle</p>
      </Dialog>,
    );

    expect(screen.getByText('Rôle')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
  });

  it('closes through the close button, by click or keyboard', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<Dialog open title="Inviter un membre" onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: 'Fermer' }));
    await user.keyboard('{Enter}');

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('asks to close on Escape, and stays open until the caller closes it', () => {
    const onClose = vi.fn();
    render(<Dialog open title="Inviter un membre" onClose={onClose} />);
    const dialog = screen.getByRole('dialog');

    const isPrevented = pressEscape(dialog);

    expect(isPrevented).toBe(true);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(dialog).toHaveAttribute('open');
  });

  it('closes when the caller sets open back to false', () => {
    const { rerender } = render(<Dialog open title="Inviter un membre" />);
    const dialog = screen.getByRole('dialog');

    rerender(<Dialog open={false} title="Inviter un membre" />);

    expect(dialog).not.toHaveAttribute('open');
  });

  it('tells the caller when the browser closes it', () => {
    const onClose = vi.fn();
    render(<Dialog open title="Inviter un membre" onClose={onClose} />);

    screen.getByRole<HTMLDialogElement>('dialog').close();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open when it mounts open in strict mode, without telling the caller', () => {
    const onClose = vi.fn();
    render(
      <StrictMode>
        <Dialog open title="Connecter un compte" onClose={onClose} />
      </StrictMode>,
    );

    expect(screen.getByRole('dialog', { name: 'Connecter un compte' })).toHaveAttribute('open');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not tell the caller of the close it asked for', () => {
    const onClose = vi.fn();
    const { rerender } = render(<Dialog open title="Inviter un membre" onClose={onClose} />);

    rerender(<Dialog open={false} title="Inviter un membre" onClose={onClose} />);
    rerender(<Dialog open title="Inviter un membre" onClose={onClose} />);
    screen.getByRole<HTMLDialogElement>('dialog').close();

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('waits for an action as an alert dialog: no close button, Escape ignored', () => {
    const onClose = vi.fn();
    render(
      <Dialog
        open
        alert
        title="Votre session a expiré"
        onClose={onClose}
        actions={<button type="button">Se reconnecter</button>}
      />,
    );
    const dialog = screen.getByRole('alertdialog', { name: 'Votre session a expiré' });

    pressEscape(dialog);

    expect(screen.queryByRole('button', { name: 'Fermer' })).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    expect(dialog).toHaveAttribute('open');
  });

  it('shows a decorative mark above the title', () => {
    render(<Dialog open alert title="Votre session a expiré" icon={<Icon name="clock" />} />);
    const dialog = screen.getByRole('alertdialog', { name: 'Votre session a expiré' });

    const mark = dialog.querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark?.parentElement).toHaveClass(iconRecipe({ iconPosition: 'top' }));
    expect(mark?.parentElement?.parentElement).toHaveClass(headTextRecipe({ iconPosition: 'top' }));
    expect(mark?.parentElement?.nextElementSibling).toBe(
      screen.getByRole('heading', { level: 2, name: 'Votre session a expiré' }),
    );
  });

  it('places the mark beside the title and the description', () => {
    render(
      <Dialog
        open
        title="Paramètres du compte"
        description="Facebook · Maison Lumen · @maisonlumen"
        icon={<NetworkBadge network="facebook" />}
        iconPosition="start"
      />,
    );
    const dialog = screen.getByRole('dialog', { name: 'Paramètres du compte' });

    expect(dialog).toHaveAccessibleDescription('Facebook · Maison Lumen · @maisonlumen');
    const title = screen.getByRole('heading', { level: 2, name: 'Paramètres du compte' });
    const mark = title.previousElementSibling;
    expect(mark).toHaveClass(iconRecipe({ iconPosition: 'start' }));
    expect(mark?.parentElement).toHaveClass(headTextRecipe({ iconPosition: 'start' }));
  });

  it.each([undefined, 'bottom'])('places the mark above the title for the place %j', (place) => {
    const iconPosition = place as DialogProps['iconPosition'];
    render(
      <Dialog
        open
        title="Inviter un membre"
        icon={<Icon name="clock" />}
        iconPosition={iconPosition}
      />,
    );

    const mark = screen.getByRole('dialog').querySelector('svg')?.parentElement;
    expect(mark).toHaveClass(iconRecipe({ iconPosition: 'top' }));
    expect(mark?.parentElement).toHaveClass(headTextRecipe({ iconPosition: 'top' }));
  });

  it.each([undefined, null, false, ''])('leaves the mark out for %j', (mark) => {
    const { container } = render(<Dialog open title="Inviter un membre" icon={mark} />);

    const iconClass = iconRecipe({ iconPosition: 'top' }).split(' ')[0] ?? '';
    expect(container.querySelector(`.${iconClass}`)).toBeNull();
  });

  it('can let an alert dialog be dismissed', () => {
    render(<Dialog open alert dismissible title="Votre session a expiré" />);

    expect(screen.getByRole('button', { name: 'Fermer' })).toBeInTheDocument();
  });

  it.each(DIALOG_SIZES)('applies the "%s" size', (size) => {
    render(<Dialog open size={size} title="Inviter un membre" />);

    expect(screen.getByRole('dialog')).toHaveClass(dialogRecipe.classNames.variants.size[size]);
  });
});
