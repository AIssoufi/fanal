import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import type { ProfileFormOutput } from '../../../schemas';
import type { ProfileFormValues } from '../../../types';
import { InformationCard, type InformationCardProps } from './InformationCard';

/** Values of the card of the demo profile. */
const VALUES: ProfileFormValues = {
  name: 'Camille Roux',
  email: 'camille@maisonlumen.fr',
  timeZone: 'Indian/Comoro',
};

/** Time zones of the mockup. */
const OPTIONS = [
  { value: 'Europe/Paris', label: 'Europe/Paris (UTC+1)' },
  { value: 'Indian/Comoro', label: 'Indian/Comoro (UTC+3)' },
  { value: 'America/Montreal', label: 'America/Montreal (UTC−5)' },
];

/** Props of {@link CardWithForm}. */
interface CardWithFormProps extends Omit<InformationCardProps, 'form'> {
  /** Error that the API gave the address. */
  emailError?: string;
}

/**
 * The card with a form of its own, filled with the demo profile, and the "Enregistrer" button of
 * the page, outside the card as in the header.
 */
function CardWithForm({ emailError, ...cardProps }: CardWithFormProps) {
  const form = useForm<ProfileFormValues, unknown, ProfileFormOutput>({ defaultValues: VALUES });

  useEffect(() => {
    if (emailError) {
      form.setError('email', { type: 'server', message: emailError });
    }
  }, [form, emailError]);

  return (
    <>
      <InformationCard form={form} {...cardProps} />
      <button type="submit" form="profile-information">
        Enregistrer
      </button>
    </>
  );
}

describe('InformationCard', () => {
  it('renders the title and the fields with only its form', () => {
    const { container } = render(<CardWithForm />);

    expect(screen.getByRole('heading', { level: 2, name: 'Informations' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveValue('Camille Roux');
    expect(screen.getByRole('combobox', { name: 'Fuseau horaire' }).children).toHaveLength(0);
    expect(container.querySelector('[aria-hidden="true"]')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows the initials and the fields of the mockup, without language nor photo', () => {
    const { container } = render(
      <CardWithForm avatarName="Camille Roux" timeZoneOptions={OPTIONS} />,
    );

    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('CR');
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveAttribute(
      'autocomplete',
      'name',
    );
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveAttribute(
      'type',
      'email',
    );
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveValue(
      'camille@maisonlumen.fr',
    );
    expect(screen.getByRole('combobox', { name: 'Fuseau horaire' })).toHaveValue('Indian/Comoro');
    expect(screen.queryByLabelText('Langue')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Changer la photo' })).toBeNull();
  });

  it('sends from the button of the page, the page left in place', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(<CardWithForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toHaveProperty('defaultPrevented', true);
  });

  it('sends nothing, and keeps the page, without onSubmit', async () => {
    const user = userEvent.setup();
    render(<CardWithForm />);

    await user.click(screen.getByRole('button', { name: 'Enregistrer' }));

    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).toHaveValue('Camille Roux');
  });

  it('shows the errors of the fields and of the card', async () => {
    render(
      <CardWithForm
        emailError="Un autre compte utilise déjà cette adresse. Choisissez-en une autre."
        formError="Le serveur ne répond pas. Vérifiez votre connexion puis réessayez."
      />,
    );

    expect(
      await screen.findByText(
        'Un autre compte utilise déjà cette adresse. Choisissez-en une autre.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveAccessibleDescription(
      'Un autre compte utilise déjà cette adresse. Choisissez-en une autre.',
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Le serveur ne répond pas. Vérifiez votre connexion puis réessayez.',
    );
  });

  it('locks the address of Visiteur Démo, with its hint, and keeps the name editable', async () => {
    const { container } = render(<CardWithForm avatarName="Visiteur Démo" isDemo />);

    expect(screen.getByText('Le compte de démonstration n’a pas de photo.')).toBeInTheDocument();
    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(email).toHaveAttribute('readonly');
    expect(email).toHaveAccessibleDescription(
      'Compte de démonstration partagé\u00a0: l’adresse ne se change pas.',
    );
    expect(screen.getByRole('textbox', { name: 'Prénom et nom' })).not.toHaveAttribute('readonly');
    expect(screen.getByRole('combobox', { name: 'Fuseau horaire' })).toBeEnabled();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves the address editable, without the hint of the demo, by default', () => {
    render(<CardWithForm avatarName="Camille Roux" />);

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).not.toHaveAttribute('readonly');
    expect(screen.queryByText('Le compte de démonstration n’a pas de photo.')).toBeNull();
  });

  it('has no axe violation', async () => {
    const { container } = render(
      <CardWithForm avatarName="Camille Roux" timeZoneOptions={OPTIONS} />,
    );

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
