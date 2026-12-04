import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../../test/axe';
import { LinkPanel } from './LinkPanel';

describe('LinkPanel', () => {
  it('asks for the address of the link without props, the field focused', async () => {
    render(<LinkPanel />);

    const panel = screen.getByRole('form', { name: 'Insérer un lien' });
    const field = screen.getByLabelText('Adresse du lien');
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute('placeholder', 'https://');
    expect(screen.getByRole('button', { name: 'Insérer le lien' })).toBeDisabled();
    expect(
      screen.getByText('Sur X, chaque lien compte pour 23 caractères quelle que soit sa longueur.'),
    ).toBeInTheDocument();
    expect(await findAxeViolations(panel)).toEqual([]);
  });

  it('inserts the address trimmed, as typed, even without a scheme', async () => {
    const onInsert = vi.fn();
    render(<LinkPanel onInsert={onInsert} />);

    await userEvent.type(screen.getByLabelText('Adresse du lien'), '  maisonlumen.fr  ');
    await userEvent.click(screen.getByRole('button', { name: 'Insérer le lien' }));

    expect(onInsert).toHaveBeenCalledWith('maisonlumen.fr');
  });

  it('inserts nothing for a blank address, even with Enter', async () => {
    const onInsert = vi.fn();
    render(<LinkPanel onInsert={onInsert} />);

    await userEvent.type(screen.getByLabelText('Adresse du lien'), '   {Enter}');

    expect(screen.getByRole('button', { name: 'Insérer le lien' })).toBeDisabled();
    expect(onInsert).not.toHaveBeenCalled();
  });

  it('closes with "Annuler" or Escape', async () => {
    const onClose = vi.fn();
    render(<LinkPanel onClose={onClose} />);

    await userEvent.keyboard('{Escape}');
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));

    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
