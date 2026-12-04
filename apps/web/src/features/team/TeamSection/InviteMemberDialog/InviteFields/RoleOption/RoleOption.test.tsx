import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../../../test/axe';
import { RoleOption } from './RoleOption';
import { option } from './RoleOption.css';

describe('RoleOption', () => {
  it('names the radio button by the role and describes it by what it allows', async () => {
    const { container } = render(
      <RoleOption
        label="Rédacteur"
        description="Écrit et programme des publications sur tous les comptes."
        name="role"
        value="editor"
      />,
    );

    const radio = screen.getByRole('radio', { name: 'Rédacteur' });
    expect(radio).toHaveAccessibleDescription(
      'Écrit et programme des publications sur tous les comptes.',
    );
    expect(radio).toHaveAttribute('value', 'editor');
    expect(radio).not.toBeChecked();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('picks the role with a click anywhere on the card', async () => {
    const onSelect = vi.fn();
    render(<RoleOption label="Lecteur" description="Consulte." onSelect={onSelect} />);

    await userEvent.click(screen.getByText('Consulte.'));

    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('draws the picked role with the accent border', () => {
    render(<RoleOption label="Administrateur" checked />);

    expect(screen.getByRole('radio', { name: 'Administrateur' })).toBeChecked();
    expect(screen.getByText('Administrateur').closest('label')).toHaveClass(
      option({ checked: true }),
    );
  });

  it('renders a radio button without description nor props', () => {
    render(<RoleOption />);

    expect(screen.getByRole('radio')).not.toHaveAttribute('aria-describedby');
  });
});
