import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../../../test/axe';
import { DELETION_DEFAULT_VALUES, DELETION_REFUSALS } from '../../../../../constants/deletion';
import type { AccountDeletionFormValues } from '../../../../../types';
import { ProofForm, type ProofFormProps } from './ProofForm';

/** Props of the form that a test changes. */
type TestedProps = Partial<Omit<ProofFormProps, 'form'>>;

/** The proof of Jade Morel, with a form of its own. */
function TestedProofForm(props: TestedProps) {
  const form = useForm<AccountDeletionFormValues>({ defaultValues: DELETION_DEFAULT_VALUES });
  return (
    <ProofForm
      id="proof"
      name="Jade Morel"
      email="jade.morel@example.com"
      hasPassword
      onSubmit={vi.fn()}
      onConfirmWithGoogle={vi.fn()}
      {...props}
      form={form}
    />
  );
}

/**
 * Finds « Continuer avec Google ».
 *
 * @returns The button.
 */
function getGoogleButton() {
  return screen.getByRole('button', { name: 'Continuer avec Google' });
}

describe('ProofForm', () => {
  it('offers the password or Google to an account with a password', async () => {
    const onConfirmWithGoogle = vi.fn();
    const { container } = render(<TestedProofForm onConfirmWithGoogle={onConfirmWithGoogle} />);

    expect(screen.getByRole('form', { name: 'Confirmez que c’est vous' })).toBeInTheDocument();
    expect(screen.getByLabelText('Mot de passe')).toHaveAttribute(
      'autocomplete',
      'current-password',
    );
    expect(screen.getByText('ou')).toHaveAttribute('aria-hidden', 'true');
    expect(getGoogleButton()).not.toHaveAttribute('aria-describedby');
    expect(screen.queryByRole('alert')).toBeNull();
    await userEvent.click(getGoogleButton());

    expect(onConfirmWithGoogle).toHaveBeenCalledOnce();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('sends an account without a password to Google, with its address', async () => {
    const { container } = render(<TestedProofForm hasPassword={false} />);

    expect(screen.queryByLabelText('Mot de passe')).toBeNull();
    expect(screen.queryByText('ou')).toBeNull();
    expect(
      screen.getByText(
        'Votre compte n’a pas de mot de passe. Confirmez avec votre compte Google ' +
          'jade.morel@example.com : vous reviendrez ici pour la dernière étape.',
      ),
    ).toBeInTheDocument();
    expect(getGoogleButton()).toBeEnabled();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([{ hasPassword: true }, { hasPassword: false }])(
    'asks for nothing more once Google confirmed the identity, with a password: $hasPassword',
    ({ hasPassword }) => {
      render(<TestedProofForm hasPassword={hasPassword} isConfirmed />);

      expect(screen.getByText('Identité confirmée')).toBeInTheDocument();
      expect(screen.getByText('jade.morel@example.com')).toBeInTheDocument();
      expect(screen.queryByLabelText('Mot de passe')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it.each([
    { name: 'a choice of the user', refusal: DELETION_REFUSALS.googleCancelled, role: 'status' },
    { name: 'a failure', refusal: DELETION_REFUSALS.googleFailed, role: 'alert' },
    { name: 'no client of Google', refusal: DELETION_REFUSALS.googleUnavailable, role: 'alert' },
    { name: 'a missing proof', refusal: DELETION_REFUSALS.googleProofMissing, role: 'alert' },
  ])('describes the button of Google with its refusal, for $name', async ({ refusal, role }) => {
    const { container } = render(<TestedProofForm refusal={refusal} />);

    expect(screen.getByRole(role)).toHaveTextContent(refusal.message);
    expect(getGoogleButton()).toHaveAccessibleDescription(refusal.message);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves the button of Google alone for another refusal', () => {
    render(<TestedProofForm refusal={DELETION_REFUSALS.serverFailed} />);

    expect(screen.getByRole('alert')).toHaveTextContent(DELETION_REFUSALS.serverFailed.message);
    expect(getGoogleButton()).not.toHaveAttribute('aria-describedby');
  });

  it('answers nothing while the deletion is on its way', async () => {
    render(<TestedProofForm isDeleting />);
    const field = screen.getByLabelText('Mot de passe');
    await userEvent.type(field, 'Lanterne2026');

    expect(field).toHaveValue('');
    expect(field).toHaveAttribute('readonly');
    expect(field).toHaveAttribute('aria-disabled', 'true');
    expect(getGoogleButton()).toBeDisabled();
  });

  it('says that Google is starting', () => {
    render(<TestedProofForm isStartingGoogle />);

    expect(screen.getByRole('button', { name: 'Connexion avec Google…' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });
});
