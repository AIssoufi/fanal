import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw/http';
import { describe, expect, it, vi } from 'vitest';

import { mockAuthState } from '../../../../../../mocks/auth/state';
import { server } from '../../../../../../mocks/server';
import { apiUrl } from '../../../../../../mocks/utils';
import { findAxeViolations } from '../../../../../../test/axe';
import { createQueryWrapper } from '../../../../../../test/query';
import { openGoogleSignUpTestSession, signInWithMocks } from '../../../../../../test/session';
import { PasswordForm } from './PasswordForm';

/** Parameters of {@link renderForm}. */
interface RenderFormParams {
  /** Called once the password changed. */
  onChanged?: () => unknown;
  /** Called by "Annuler". */
  onCancel?: () => unknown;
}

/** Parameters of {@link isBefore}. */
interface IsBeforeParams {
  /** Element expected first in the document. */
  first: Element;
  /** Element expected after it. */
  second: Element;
}

/**
 * Tells whether an element comes before another one in the document, the order in which the
 * buttons stack on a phone.
 *
 * @param params The two elements.
 * @returns `true` when `second` follows `first`.
 */
function isBefore({ first, second }: IsBeforeParams) {
  return Boolean(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING);
}

/**
 * Renders the form for the signed-in demo account, inside a data layer.
 *
 * @param params The callbacks of the form.
 * @returns The render result.
 */
async function renderForm({ onChanged, onCancel }: RenderFormParams = {}) {
  await signInWithMocks();
  return render(<PasswordForm onChanged={onChanged} onCancel={onCancel} />, {
    wrapper: createQueryWrapper(),
  });
}

describe('PasswordForm', () => {
  it('renders the fields of the mockup without any prop, the current password focused', async () => {
    render(<PasswordForm />, { wrapper: createQueryWrapper() });

    await waitFor(() => {
      expect(screen.getByLabelText('Mot de passe actuel')).toHaveFocus();
    });
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveAttribute(
      'autocomplete',
      'current-password',
    );
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAttribute(
      'autocomplete',
      'new-password',
    );
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAccessibleDescription(
      '8 caractères minimum, dont un chiffre et une majuscule',
    );
    expect(screen.getByRole('button', { name: 'Mettre à jour' })).toHaveAttribute('type', 'submit');
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveAttribute('type', 'button');
  });

  it('puts "Mettre à jour" before "Annuler", the order a phone stacks them in', () => {
    render(<PasswordForm />, { wrapper: createQueryWrapper() });

    expect(
      isBefore({
        first: screen.getByRole('button', { name: 'Mettre à jour' }),
        second: screen.getByRole('button', { name: 'Annuler' }),
      }),
    ).toBe(true);
  });

  it('changes the password, then calls onChanged', async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    await renderForm({ onChanged });

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Lanterne2026');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour' }));

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
    expect(mockAuthState.accounts[0]?.password).toBe('Phare2027');
  });

  it('sends with the Enter key', async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    await renderForm({ onChanged });

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Lanterne2026');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027{Enter}');

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
  });

  it('shows the errors under their fields, the hint replaced', async () => {
    const user = userEvent.setup();
    await renderForm();

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'phare');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour' }));

    expect(await screen.findByText('Saisissez votre mot de passe actuel.')).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAccessibleDescription(
      'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
    );
  });

  it('tells a wrong current password under its field', async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    await renderForm({ onChanged });

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Lanterne2027');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour' }));

    expect(await screen.findByText('Mot de passe actuel incorrect.')).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveFocus();
    expect(onChanged).not.toHaveBeenCalled();
  });

  it('tells a lost network under the buttons', async () => {
    const user = userEvent.setup();
    server.use(http.post(apiUrl('/me/password'), () => HttpResponse.error()));
    await renderForm();

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Lanterne2026');
    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027');
    await user.click(screen.getByRole('button', { name: 'Mettre à jour' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
  });

  it('closes without sending from "Annuler"', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    await renderForm({ onCancel });

    await user.type(screen.getByLabelText('Mot de passe actuel'), 'Lanterne2026');
    await user.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(mockAuthState.accounts[0]?.password).toBe('Lanterne2026');
  });

  it('has no axe violation, errors shown', async () => {
    const user = userEvent.setup();
    const { container } = await renderForm();

    await user.click(screen.getByRole('button', { name: 'Mettre à jour' }));
    await screen.findByText('Saisissez votre mot de passe actuel.');

    expect(await findAxeViolations(container)).toEqual([]);
  });
});

describe('PasswordForm of an account without a password', () => {
  /**
   * Renders the form of Jade Morel, signed up with Google, inside a data layer.
   *
   * @param onChanged Called once the password is saved.
   * @returns The render result and the id of the account.
   */
  async function renderChoiceForm(onChanged?: () => unknown) {
    const { user } = await openGoogleSignUpTestSession();
    const result = render(<PasswordForm needsCurrentPassword={false} onChanged={onChanged} />, {
      wrapper: createQueryWrapper(),
    });
    return { ...result, accountId: user.id };
  }

  it('holds the new password alone, focused, and "Enregistrer le mot de passe"', async () => {
    await renderChoiceForm();

    await waitFor(() => {
      expect(screen.getByLabelText('Nouveau mot de passe')).toHaveFocus();
    });
    expect(screen.queryByLabelText('Mot de passe actuel')).toBeNull();
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAccessibleDescription(
      '8 caractères minimum, dont un chiffre et une majuscule',
    );
    expect(screen.getByRole('button', { name: 'Enregistrer le mot de passe' })).toHaveAttribute(
      'type',
      'submit',
    );
    expect(screen.getByRole('button', { name: 'Annuler' })).toHaveAttribute('type', 'button');
    expect(screen.queryByRole('button', { name: 'Mettre à jour' })).toBeNull();
  });

  it('puts "Enregistrer le mot de passe" before "Annuler", in the same row', async () => {
    await renderChoiceForm();

    const saveButton = screen.getByRole('button', { name: 'Enregistrer le mot de passe' });
    const cancelButton = screen.getByRole('button', { name: 'Annuler' });
    expect(isBefore({ first: saveButton, second: cancelButton })).toBe(true);
    expect(saveButton.parentElement).toBe(cancelButton.parentElement);
  });

  it('saves the first password with the Enter key, then calls onChanged', async () => {
    const user = userEvent.setup();
    const onChanged = vi.fn();
    const { accountId } = await renderChoiceForm(onChanged);

    await user.type(screen.getByLabelText('Nouveau mot de passe'), 'Phare2027{Enter}');

    await waitFor(() => {
      expect(onChanged).toHaveBeenCalledTimes(1);
    });
    expect(mockAuthState.accounts.find(({ id }) => id === accountId)?.password).toBe('Phare2027');
  });

  it('shows the rules under the new password, and no error of a current one', async () => {
    const user = userEvent.setup();
    await renderChoiceForm();

    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));

    await waitFor(() => {
      expect(screen.getByLabelText('Nouveau mot de passe')).toHaveAccessibleDescription(
        'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
      );
    });
    expect(screen.queryByText('Saisissez votre mot de passe actuel.')).toBeNull();
  });

  it('has no axe violation, errors shown', async () => {
    const user = userEvent.setup();
    const { container } = await renderChoiceForm();

    await user.click(screen.getByRole('button', { name: 'Enregistrer le mot de passe' }));
    await screen.findByText(
      'Le mot de passe doit faire 8 caractères minimum, dont un chiffre et une majuscule.',
    );

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
