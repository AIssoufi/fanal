import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { mockAuthState } from '../../../../mocks/auth/state';
import { MOCK_LAMP_ALT_TEXT, MOCK_MEDIA_SEEDS } from '../../../../mocks/media/constants';
import { mockMediaState } from '../../../../mocks/media/state';
import { server } from '../../../../mocks/server';
import { apiUrl } from '../../../../mocks/utils';
import { findAxeViolations } from '../../../../test/axe';
import { createQueryWrapper } from '../../../../test/query';
import { openTestSession } from '../../../../test/session';
import { MediaPicker, type MediaPickerProps } from './MediaPicker';

/** Ids of the media of the mocks, by name. */
const IDS = Object.fromEntries(MOCK_MEDIA_SEEDS.map(({ id, name }) => [name, id]));

/** Label of the field of the description of a single image (MediaPicker mockup). */
const ALT_LABEL = 'Description de l’image pour les personnes malvoyantes';

/**
 * Signs in, then renders the dialog open on the library of the mocks.
 *
 * @param props Props of the dialog.
 * @returns The result of the render.
 */
function renderOpen(props: MediaPickerProps = {}) {
  openTestSession();
  return render(<MediaPicker open timeZone="Europe/Paris" {...props} />, {
    wrapper: createQueryWrapper(),
  });
}

/**
 * Finds the dialog.
 *
 * @returns The "Ajouter un média" dialog.
 */
function dialog() {
  return screen.getByRole('dialog', { name: 'Ajouter un média' });
}

/**
 * Finds a media of the library, once it is read.
 *
 * @param name Name of the media.
 * @returns Its toggle button.
 */
function findOption(name: string) {
  return screen.findByRole('button', { name: new RegExp(`^${name}`) });
}

describe('MediaPicker', () => {
  it('renders nothing open without props', () => {
    render(<MediaPicker />, { wrapper: createQueryWrapper() });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the library of the workspace, with nothing chosen', async () => {
    const { baseElement } = renderOpen();

    expect(
      within(dialog()).getByText(
        'Images et vidéos déjà utilisées par l’équipe. Choisissez jusqu’à 4 médias.',
      ),
    ).toBeInTheDocument();
    expect(await findOption('Suspension Opaline')).toHaveAccessibleName(
      'Suspension Opaline Photo · 2 déc.',
    );
    expect(screen.getByRole('button', { name: /^Soufflage en accéléré/ })).toHaveAccessibleName(
      'Soufflage en accéléré Vidéo · 24 nov.',
    );
    expect(within(dialog()).getByRole('list')).toBeInTheDocument();
    expect(
      within(within(dialog()).getByRole('list')).getAllByRole('button', { pressed: false }),
    ).toHaveLength(8);
    expect(screen.getByRole('button', { name: 'Bibliothèque' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('status')).toHaveTextContent('Aucun média choisi');
    expect(screen.getByRole('button', { name: 'Ajouter le média' })).toBeEnabled();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(await findAxeViolations(baseElement)).toEqual([]);
  });

  it('numbers the media in the order they are chosen', async () => {
    const user = userEvent.setup();
    renderOpen();

    await user.click(await findOption('Le four de l’atelier'));
    await user.click(await findOption('Suspension Opaline'));
    await user.click(await findOption('Soufflage en accéléré'));

    expect(await findOption('Le four de l’atelier')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('3 sur 4 choisis');
    expect(screen.getByRole('button', { name: 'Ajouter 3 médias' })).toBeInTheDocument();
    await user.click(await findOption('Le four de l’atelier'));
    expect(await findOption('Le four de l’atelier')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toHaveTextContent('2 sur 4 choisis');
  });

  it('chooses the media of the post when it opens, and gives them back in their order', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const selectedIds = [IDS['Verrier au travail'] ?? '', IDS['Suspension Opaline'] ?? ''];
    renderOpen({ selectedIds, onAdd });

    expect(await findOption('Verrier au travail')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toHaveTextContent('2 sur 4 choisis');
    await user.click(await findOption('Soufflage en accéléré'));
    await user.click(screen.getByRole('button', { name: 'Ajouter 3 médias' }));

    expect(onAdd).toHaveBeenCalledWith([...selectedIds, IDS['Soufflage en accéléré']]);
  });

  it('disables the other media once 4 are chosen', async () => {
    const user = userEvent.setup();
    renderOpen();
    const names = [
      'Suspension Opaline',
      'Le four de l’atelier',
      'Verrier au travail',
      'Teintes ambre',
    ];

    for (const name of names) {
      await user.click(await findOption(name));
    }

    expect(screen.getByRole('status')).toHaveTextContent('4 sur 4 choisis');
    expect(await findOption('Vitrine de la boutique')).toBeDisabled();
    expect(await findOption('Teintes ambre')).toBeEnabled();
    await user.click(await findOption('Teintes ambre'));
    expect(await findOption('Vitrine de la boutique')).toBeEnabled();
  });

  it('asks a description for each image chosen, the one of the library first', async () => {
    const user = userEvent.setup();
    renderOpen();

    await user.click(await findOption('Suspension Opaline'));
    expect(screen.getByRole('textbox', { name: ALT_LABEL })).toHaveValue(MOCK_LAMP_ALT_TEXT);
    expect(screen.getByRole('textbox', { name: ALT_LABEL })).toHaveAccessibleDescription(
      'Lue par les lecteurs d’écran sur les réseaux qui le permettent.',
    );

    await user.click(await findOption('Soufflage en accéléré'));
    expect(screen.getAllByRole('textbox')).toHaveLength(1);

    await user.click(await findOption('Le four de l’atelier'));
    expect(
      screen.getByRole('textbox', { name: `${ALT_LABEL} · Suspension Opaline` }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: `${ALT_LABEL} · Le four de l’atelier` }),
    ).toHaveValue('');
  });

  it('saves the descriptions that changed, then gives the media to the post', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    renderOpen({ onAdd });
    const ovenId = IDS['Le four de l’atelier'] ?? '';

    await user.click(await findOption('Le four de l’atelier'));
    await user.type(screen.getByRole('textbox', { name: ALT_LABEL }), ' Le four allumé ');
    await user.click(screen.getByRole('button', { name: 'Ajouter le média' }));

    expect(onAdd).toHaveBeenCalledWith([ovenId]);
    expect(mockMediaState.altTexts.get(ovenId)).toBe('Le four allumé');
  });

  it('keeps the dialog open when a description cannot be saved', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    renderOpen({ onAdd });
    server.use(
      http.patch(apiUrl('/media/{media_id}'), () => HttpResponse.json({}, { status: 503 })),
    );

    await user.click(await findOption('Le four de l’atelier'));
    await user.type(screen.getByRole('textbox', { name: ALT_LABEL }), 'Le four');
    await user.click(screen.getByRole('button', { name: 'Ajouter le média' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Impossible d’enregistrer la description. Réessayez.',
    );
    expect(onAdd).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: ALT_LABEL })).toHaveValue('Le four');
  });

  it('starts again from the post at each opening', async () => {
    const user = userEvent.setup();
    const { rerender } = renderOpen();

    await user.click(await findOption('Suspension Opaline'));
    rerender(<MediaPicker open={false} />);
    rerender(<MediaPicker open />);

    expect(await findOption('Suspension Opaline')).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('status')).toHaveTextContent('Aucun média choisi');
  });

  it('closes with "Annuler" without giving the media', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    const onClose = vi.fn();
    renderOpen({ onAdd, onClose });

    await user.click(await findOption('Suspension Opaline'));
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onClose).toHaveBeenCalledOnce();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('uploads files of the computer, then chooses them in the library', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    renderOpen({ onAdd, selectedIds: [IDS['Suspension Opaline'] ?? ''] });
    await findOption('Suspension Opaline');

    await user.click(screen.getByRole('button', { name: 'Importer' }));
    expect(screen.getByRole('button', { name: 'Importer' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.queryByText(/^Images et vidéos déjà utilisées/u)).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
    await user.upload(screen.getByLabelText('Parcourir les fichiers'), [
      new File(['png'], 'Le verre.png', { type: 'image/png' }),
    ]);

    expect(await findOption('Le verre')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Bibliothèque' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent('2 sur 4 choisis');
    await user.type(
      screen.getByRole('textbox', { name: `${ALT_LABEL} · Le verre` }),
      'Verre soufflé ambré',
    );
    await user.click(screen.getByRole('button', { name: 'Ajouter 2 médias' }));
    expect(onAdd).toHaveBeenCalledWith([IDS['Suspension Opaline'], expect.any(String)]);
  });

  it('stays on "Importer" to tell the refused files', async () => {
    const user = userEvent.setup({ applyAccept: false });
    renderOpen();

    await user.click(screen.getByRole('button', { name: 'Importer' }));
    await user.upload(screen.getByLabelText('Parcourir les fichiers'), [
      new File(['pdf'], 'Notes.pdf', { type: 'application/pdf' }),
    ]);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      '« Notes.pdf » n’est pas une image ou une vidéo acceptée',
    );
    expect(screen.getByRole('button', { name: 'Importer' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('opens on the library each time', async () => {
    const user = userEvent.setup();
    const { rerender } = renderOpen();

    await user.click(screen.getByRole('button', { name: 'Importer' }));
    rerender(<MediaPicker open={false} />);
    rerender(<MediaPicker open />);

    expect(screen.getByRole('button', { name: 'Bibliothèque' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await findOption('Suspension Opaline')).toBeInTheDocument();
  });

  it('tells a library without media', async () => {
    openTestSession();
    const [account] = mockAuthState.accounts;
    if (account) {
      account.workspace = { ...account.workspace, id: 'autre-espace' };
    }
    render(<MediaPicker open />, { wrapper: createQueryWrapper() });

    expect(
      await screen.findByText('La bibliothèque ne contient encore aucun média.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('offers to read the library again when it cannot be read', async () => {
    const user = userEvent.setup();
    renderOpen();
    server.use(http.get(apiUrl('/media'), () => HttpResponse.json({}, { status: 503 })));

    expect(await screen.findByText('Impossible de charger la bibliothèque.')).toBeInTheDocument();
    server.resetHandlers();
    await user.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(await findOption('Suspension Opaline')).toBeInTheDocument();
    expect(screen.queryByText('Impossible de charger la bibliothèque.')).toBeNull();
  });
});
