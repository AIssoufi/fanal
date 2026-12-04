import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { InviteFields } from './InviteFields';

/** Name of the review box of an editor. */
const REVIEW = 'Faire valider ses publications avant envoi';

describe('InviteFields', () => {
  it('shows the address, the three roles and the review of an editor', async () => {
    const { container } = render(
      <InviteFields email="lea@maisonlumen.fr" role="editor" requiresReview />,
    );

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveValue(
      'lea@maisonlumen.fr',
    );
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveAttribute(
      'placeholder',
      'prenom@maisonlumen.fr',
    );
    const group = screen.getByRole('group', { name: 'Rôle' });
    expect(group).toBeInTheDocument();
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'admin',
      'editor',
      'viewer',
    ]);
    expect(screen.getByRole('radio', { name: 'Rédacteur' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Administrateur' })).toHaveAccessibleDescription(
      'Gère les comptes, l’équipe et publie sans validation.',
    );
    expect(screen.getByRole('checkbox', { name: REVIEW })).toBeChecked();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each(['admin', 'viewer'] as const)('hides the review for a %s', (role) => {
    render(<InviteFields role={role} requiresReview />);

    expect(screen.queryByRole('checkbox', { name: REVIEW })).not.toBeInTheDocument();
  });

  it('tells each change of the user', async () => {
    const onEmailChange = vi.fn();
    const onRoleChange = vi.fn();
    const onReviewChange = vi.fn();
    render(
      <InviteFields
        onEmailChange={onEmailChange}
        onRoleChange={onRoleChange}
        onReviewChange={onReviewChange}
      />,
    );

    await userEvent.type(screen.getByRole('textbox', { name: 'Adresse e-mail' }), 'l');
    await userEvent.click(screen.getByRole('radio', { name: 'Lecteur' }));
    await userEvent.click(screen.getByRole('checkbox', { name: REVIEW }));

    expect(onEmailChange).toHaveBeenCalledWith('l');
    expect(onRoleChange).toHaveBeenCalledWith('viewer');
    expect(onReviewChange).toHaveBeenCalledWith(true);
  });

  it('marks the address invalid with its message, and tells a failure as an alert', () => {
    render(
      <InviteFields
        emailError="Cette personne fait déjà partie de l’équipe."
        failure="Le serveur ne répond pas."
      />,
    );

    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(email).toHaveAttribute('aria-invalid', 'true');
    expect(email).toHaveAccessibleDescription('Cette personne fait déjà partie de l’équipe.');
    expect(screen.getByRole('alert')).toHaveTextContent('Le serveur ne répond pas.');
  });

  it('sends with Enter in the address', async () => {
    const onSubmit = vi.fn(() => true);
    render(<InviteFields onSubmit={onSubmit} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Adresse e-mail' }), 'lea{Enter}');

    expect(onSubmit).toHaveBeenCalledOnce();
  });

  it.each([
    ['when the invitation did not leave', () => false],
    ['without a handler, as nothing left', undefined],
  ])('puts the focus back on the address %s', async (_case, onSubmit) => {
    render(<InviteFields onSubmit={onSubmit} />);
    const viewer = screen.getByRole<HTMLInputElement>('radio', { name: 'Lecteur' });

    await userEvent.click(viewer);
    fireEvent.submit(viewer.form ?? document.body);

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' })).toHaveFocus();
  });

  it('keeps the focus where it is once the invitation left', async () => {
    render(<InviteFields onSubmit={() => true} />);
    const viewer = screen.getByRole<HTMLInputElement>('radio', { name: 'Lecteur' });

    await userEvent.click(viewer);
    fireEvent.submit(viewer.form ?? document.body);

    expect(viewer).toHaveFocus();
  });

  it('gives the address field to the ref of the dialog', async () => {
    const emailRef = createRef<HTMLInputElement>();
    render(<InviteFields emailRef={emailRef} onSubmit={() => false} />);

    expect(emailRef.current).toBe(screen.getByRole('textbox', { name: 'Adresse e-mail' }));
    const viewer = screen.getByRole<HTMLInputElement>('radio', { name: 'Lecteur' });
    await userEvent.click(viewer);
    fireEvent.submit(viewer.form ?? document.body);
    expect(emailRef.current).toHaveFocus();
  });

  it('renders the form of an editor without props', () => {
    render(<InviteFields />);

    expect(screen.getByRole('radio', { name: 'Rédacteur' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: REVIEW })).not.toBeChecked();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
