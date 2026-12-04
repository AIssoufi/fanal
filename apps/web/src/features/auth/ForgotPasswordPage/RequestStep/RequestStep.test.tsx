import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithRouter } from '../../../../test/router';
import { RequestStep } from './RequestStep';

/** Message of a link that no longer works. */
const INVALID_LINK =
  'Ce lien n’est plus valable : il a expiré ou a déjà servi. Demandez-en un nouveau.';

describe('RequestStep', () => {
  it('asks for the address, without telling about a link, without props', async () => {
    await renderWithRouter({ ui: <RequestStep /> });

    expect(
      screen.getByRole('heading', { level: 1, name: 'Mot de passe oublié' }),
    ).not.toHaveFocus();
    expect(screen.getByLabelText('Adresse e-mail')).toHaveAttribute('type', 'email');
    expect(screen.getByRole('button', { name: 'Envoyer le lien' })).toBeEnabled();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('tells a link that no longer works above the field, and focuses the title', async () => {
    await renderWithRouter({ ui: <RequestStep isLinkInvalid autoFocus /> });

    expect(screen.getByRole('alert')).toHaveTextContent(INVALID_LINK);
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('calls onSent with the address once the request is taken', async () => {
    const user = userEvent.setup();
    const onSent = vi.fn();
    await renderWithRouter({ ui: <RequestStep onSent={onSent} /> });

    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille@maisonlumen.fr{Enter}');

    await vi.waitFor(() => {
      expect(onSent).toHaveBeenCalledWith('camille@maisonlumen.fr');
    });
  });
});
