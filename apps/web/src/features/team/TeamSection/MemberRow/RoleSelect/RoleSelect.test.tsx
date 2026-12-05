import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { RoleSelect } from './RoleSelect';

describe('RoleSelect', () => {
  it('renders the three roles under the label « Rôle » without props', () => {
    render(<RoleSelect />);

    const menu = screen.getByRole('combobox', { name: 'Rôle' });
    expect(menu).toHaveValue('admin');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Administrateur',
      'Rédacteur',
      'Lecteur',
    ]);
    expect(menu).not.toHaveAttribute('aria-disabled');
  });

  it('shows the role of the member under its label, and sends the choice', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <RoleSelect label="Rôle de Paul Garnier" value="viewer" onChange={onChange} />,
    );

    const menu = screen.getByRole('combobox', { name: 'Rôle de Paul Garnier' });
    expect(menu).toHaveValue('viewer');
    await userEvent.selectOptions(menu, 'Rédacteur');

    expect(onChange).toHaveBeenCalledExactlyOnceWith('editor');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('waits while a change is on its way, focusable but refusing another choice', async () => {
    const onChange = vi.fn();
    const { container } = render(
      <RoleSelect label="Rôle de Paul Garnier" value="editor" isSaving onChange={onChange} />,
    );

    const menu = screen.getByRole('combobox', { name: 'Rôle de Paul Garnier' });
    expect(menu).toHaveAttribute('aria-disabled', 'true');
    expect(menu).toHaveAttribute('aria-busy', 'true');
    expect(menu).toBeEnabled();
    await userEvent.selectOptions(menu, 'Lecteur');

    expect(onChange).not.toHaveBeenCalled();
    expect(menu).toHaveValue('editor');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each(['owner', '', null, 42])('shows « Administrateur » for the unknown role %j', (value) => {
    render(<RoleSelect value={value} />);

    expect(screen.getByRole('combobox', { name: 'Rôle' })).toHaveValue('admin');
  });

  it('sends nothing without onChange', async () => {
    render(<RoleSelect value="viewer" />);

    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Rôle' }), 'Rédacteur');

    expect(screen.getByRole('combobox', { name: 'Rôle' })).toHaveValue('viewer');
  });
});
