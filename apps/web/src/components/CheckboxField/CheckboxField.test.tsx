import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { CheckboxField } from './CheckboxField';

describe('CheckboxField', () => {
  it('names the box with its label', async () => {
    const { container } = render(
      <CheckboxField defaultChecked>Rester connecté sur cet ordinateur</CheckboxField>,
    );

    expect(
      screen.getByRole('checkbox', { name: 'Rester connecté sur cet ordinateur' }),
    ).toBeChecked();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('ticks with a click on its label and with the space key', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<CheckboxField onChange={onChange}>J’accepte les conditions</CheckboxField>);
    const box = screen.getByRole('checkbox');

    await user.click(screen.getByText('J’accepte les conditions'));
    expect(box).toBeChecked();
    await user.keyboard(' ');

    expect(box).not.toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('stays a check box whatever type it is given', () => {
    render(<CheckboxField {...({ type: 'text' } as object)}>Choix</CheckboxField>);

    expect(screen.getByRole('checkbox', { name: 'Choix' })).toBeInTheDocument();
  });

  it('renders an unnamed box without props', () => {
    render(<CheckboxField />);

    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('renders the body size for an unknown size', () => {
    render(<CheckboxField size={'huge' as 'body'}>Choix</CheckboxField>);

    expect(screen.getByRole('checkbox', { name: 'Choix' })).toBeInTheDocument();
  });

  it('draws each size its own way, and an unknown size as the body', () => {
    const { rerender } = render(<CheckboxField size="body">Choix</CheckboxField>);
    const rowClassOf = () => screen.getByText('Choix').closest('label')?.className;
    const bodyClass = rowClassOf();

    rerender(<CheckboxField size="label">Choix</CheckboxField>);
    const labelClass = rowClassOf();
    rerender(<CheckboxField size="small">Choix</CheckboxField>);
    const smallClass = rowClassOf();
    rerender(<CheckboxField size={'huge' as 'body'}>Choix</CheckboxField>);

    expect(new Set([bodyClass, labelClass, smallClass]).size).toBe(3);
    expect(rowClassOf()).toBe(bodyClass);
  });
});
