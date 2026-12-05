import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { createQueryWrapper } from '../../../../../test/query';
import { openTestSession } from '../../../../../test/session';
import { TextToolbar } from './TextToolbar';

describe('TextToolbar', () => {
  it('renders its buttons without props, the formatting unavailable', async () => {
    const { container } = render(<TextToolbar />);

    for (const name of ['Gras', 'Italique', 'Souligné']) {
      const button = screen.getByRole('button', { name });
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAccessibleDescription(
        'Les réseaux ne publient que du texte brut : la mise en forme n’est pas disponible.',
      );
    }
    expect(screen.getByRole('button', { name: 'Insérer un emoji' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Insérer un lien' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Ajouter un hashtag' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Mentionner un compte' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('reaches the formatting from the keyboard, which inserts nothing', async () => {
    const onInsert = vi.fn();
    render(<TextToolbar onInsert={onInsert} />);

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Gras' })).toHaveFocus();
    await userEvent.keyboard('{Enter} ');
    await userEvent.click(screen.getByRole('button', { name: 'Souligné' }));

    expect(onInsert).not.toHaveBeenCalled();
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
  });

  it('inserts an emoji, then closes its panel', async () => {
    const onInsert = vi.fn();
    render(<TextToolbar onInsert={onInsert} />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    expect(screen.getByRole('button', { name: 'Insérer un emoji' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: 'ampoule' }));

    expect(onInsert).toHaveBeenCalledWith('💡');
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
  });

  it('inserts a link typed in its panel', async () => {
    const onInsert = vi.fn();
    render(<TextToolbar onInsert={onInsert} />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    await userEvent.keyboard('https://maisonlumen.fr{Enter}');

    expect(onInsert).toHaveBeenCalledWith('https://maisonlumen.fr');
    expect(screen.queryByRole('form', { name: 'Insérer un lien' })).toBeNull();
  });

  it('shows the media button only with a way to add media', () => {
    render(<TextToolbar />);

    expect(screen.queryByRole('button', { name: 'Ajouter une image ou une vidéo' })).toBeNull();
  });

  it('opens the dialog of the media, after closing a panel', async () => {
    const onAddMedia = vi.fn();
    render(
      <>
        <TextToolbar onAddMedia={onAddMedia} mediaButtonId="media" mediaErrorId="media-error" />
        <p id="media-error">Décrivez chaque image pour les personnes malvoyantes.</p>
      </>,
    );
    const button = screen.getByRole('button', { name: 'Ajouter une image ou une vidéo' });

    expect(button).toHaveAttribute('id', 'media');
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAccessibleDescription(
      'Décrivez chaque image pour les personnes malvoyantes.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    await userEvent.click(button);
    expect(onAddMedia).toHaveBeenCalledOnce();
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
  });

  it('shows one panel at a time, and closes it with its button', async () => {
    render(<TextToolbar />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
    expect(screen.getByRole('form', { name: 'Insérer un lien' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    expect(screen.queryByRole('form', { name: 'Insérer un lien' })).toBeNull();
  });

  it('gives the focus back to the button of a panel closed by Escape or "Annuler"', async () => {
    render(<TextToolbar />);

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    await userEvent.click(screen.getByRole('button', { name: 'feu' }));
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    screen.getByRole('button', { name: 'feu' }).focus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Emojis' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Insérer un emoji' })).toHaveFocus();

    await userEvent.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('form', { name: 'Insérer un lien' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Insérer un lien' })).toHaveFocus();
  });

  it('inserts a hashtag of the team, then gives the focus back on Escape', async () => {
    const onInsert = vi.fn();
    openTestSession();
    render(<TextToolbar onInsert={onInsert} />, { wrapper: createQueryWrapper() });
    const hashtagButton = screen.getByRole('button', { name: 'Ajouter un hashtag' });

    await userEvent.click(hashtagButton);
    expect(hashtagButton).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(await screen.findByRole('button', { name: '#artisanat · 24' }));
    expect(onInsert).toHaveBeenCalledWith('#artisanat');
    expect(screen.queryByRole('group', { name: 'Hashtags' })).toBeNull();

    await userEvent.click(hashtagButton);
    (await screen.findByRole('button', { name: '#faitmain · 15' })).focus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Hashtags' })).toBeNull();
    expect(hashtagButton).toHaveFocus();
  });

  it('inserts the handle of an account found, then gives the focus back on Escape', async () => {
    const onInsert = vi.fn();
    openTestSession();
    render(<TextToolbar onInsert={onInsert} />, { wrapper: createQueryWrapper() });
    const mentionButton = screen.getByRole('button', { name: 'Mentionner un compte' });

    await userEvent.click(mentionButton);
    expect(mentionButton).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByRole('searchbox', { name: 'Rechercher un compte à mentionner' }),
    ).toHaveFocus();
    await userEvent.keyboard('lyon');
    await userEvent.click(
      await screen.findByRole('button', { name: 'Ville de Lyon @villedelyon · X' }),
    );
    expect(onInsert).toHaveBeenCalledWith('@villedelyon');
    expect(screen.queryByRole('group', { name: 'Mentionner un compte' })).toBeNull();

    await userEvent.click(mentionButton);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Mentionner un compte' })).toBeNull();
    expect(mentionButton).toHaveFocus();
  });
});
