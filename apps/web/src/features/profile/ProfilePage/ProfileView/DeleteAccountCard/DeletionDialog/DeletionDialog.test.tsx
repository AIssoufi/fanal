import { fireEvent, render, screen, within } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { SubmitEvent } from 'react';
import { useForm } from 'react-hook-form';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../../test/axe';
import { DELETION_DEFAULT_VALUES } from '../../../../constants/deletion';
import type { AccountDeletionFormValues } from '../../../../types';
import { DeletionDialog, type DeletionDialogProps } from './DeletionDialog';

/** Title of the dialog, with its no-break space. */
const TITLE = /^Supprimer votre compte\s\?$/;

/** Props of the dialog that a test changes. */
type TestedProps = Partial<Omit<DeletionDialogProps, 'form'>>;

/** The dialog of Inès Morel, with a form of its own. */
function TestedDialog(props: TestedProps) {
  const form = useForm<AccountDeletionFormValues>({ defaultValues: DELETION_DEFAULT_VALUES });
  return (
    <DeletionDialog
      isOpen
      summary={{ deleted: ['Votre nom'], kept: ['Vos publications'] }}
      name="Inès Morel"
      email="ines@example.com"
      hasPassword
      onSubmit={vi.fn()}
      onConfirmWithGoogle={vi.fn()}
      onClose={vi.fn()}
      {...props}
      form={form}
    />
  );
}

/**
 * Finds the dialog on screen.
 *
 * @returns The queries of the dialog.
 */
function getDialog() {
  return within(screen.getByRole('dialog', { name: TITLE }));
}

/** Fires the event that browsers send to the open dialog on Escape, which jsdom does not. */
function pressEscape() {
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }));
}

describe('DeletionDialog', () => {
  it('tells what goes and what stays before the proof, the focus on its title', async () => {
    const { container } = render(<TestedDialog />);
    const dialog = getDialog();

    expect(dialog.getByRole('heading', { name: TITLE })).toHaveFocus();
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      'La suppression est définitive. Votre compte ne pourra pas être récupéré.',
    );
    expect(dialog.getAllByRole('heading', { level: 3 }).map((title) => title.textContent)).toEqual([
      'Ce qui est supprimé',
      'Ce qui reste',
      'Confirmez que c’est vous',
    ]);
    expect(dialog.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Votre nom',
      'Vos publications',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('has no list of what stays when nothing does', () => {
    render(<TestedDialog summary={{ deleted: ['Votre nom'], kept: [] }} />);

    expect(getDialog().queryByRole('heading', { name: 'Ce qui reste' })).toBeNull();
    expect(getDialog().getAllByRole('list')).toHaveLength(1);
  });

  it('sends the proof from its button, outside the form, and from Enter in the field', async () => {
    const onSubmit = vi.fn((event: SubmitEvent<HTMLFormElement>) => {
      event.preventDefault();
    });
    render(<TestedDialog onSubmit={onSubmit} />);
    await userEvent.click(getDialog().getByRole('button', { name: 'Supprimer définitivement' }));
    expect(onSubmit).toHaveBeenCalledOnce();

    await userEvent.type(getDialog().getByLabelText('Mot de passe'), 'Atelier2026{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(2);
  });

  it('closes from "Garder mon compte" and from Escape', async () => {
    const onClose = vi.fn();
    render(<TestedDialog onClose={onClose} />);
    await userEvent.click(getDialog().getByRole('button', { name: 'Garder mon compte' }));
    expect(onClose).toHaveBeenCalledOnce();

    pressEscape();
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('answers nothing and stays open while the deletion is on its way', () => {
    const onClose = vi.fn();
    render(<TestedDialog isDeleting onClose={onClose} />);
    pressEscape();

    expect(onClose).not.toHaveBeenCalled();
    expect(getDialog().getByRole('button', { name: 'Garder mon compte' })).toBeDisabled();
    expect(getDialog().getByRole('button', { name: 'Suppression…' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
    expect(getDialog().queryByRole('button', { name: 'Fermer' })).toBeNull();
  });

  it('waits for Google before a deletion, but may still close', () => {
    render(<TestedDialog isStartingGoogle />);

    expect(getDialog().getByRole('button', { name: 'Supprimer définitivement' })).toBeDisabled();
    expect(getDialog().getByRole('button', { name: 'Garder mon compte' })).toBeEnabled();
  });

  it('shows nothing while closed', () => {
    render(<TestedDialog isOpen={false} />);

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
