import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TextField, type TextFieldProps } from './TextField';

const PASSWORD_HINT = '8 caractères minimum';
const PASSWORD_ERROR = 'Le mot de passe doit respecter les trois règles.';

describe('TextField', () => {
  it('renders a text input when its props are missing', () => {
    render(<TextField {...({} as TextFieldProps)} />);

    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('is named by its label and takes the typed text', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<TextField label="Adresse e-mail" type="email" onChange={onChange} />);

    await user.tab();
    await user.keyboard('camille@maisonlumen.fr');

    const input = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(input).toHaveFocus();
    expect(input).toHaveValue('camille@maisonlumen.fr');
    expect(onChange).toHaveBeenCalledTimes('camille@maisonlumen.fr'.length);
  });

  it('keeps the native type, such as a time', () => {
    render(<TextField label="Heure" type="time" defaultValue="09:30" />);

    expect(screen.getByLabelText('Heure')).toHaveAttribute('type', 'time');
    expect(screen.getByLabelText('Heure')).toHaveValue('09:30');
  });

  it('describes the input with its hint, then with its error', () => {
    const { rerender } = render(
      <TextField label="Mot de passe" type="password" hint={PASSWORD_HINT} />,
    );
    const input = screen.getByLabelText('Mot de passe');

    expect(input).toHaveAccessibleDescription(PASSWORD_HINT);
    expect(input).toBeValid();

    rerender(
      <TextField
        label="Mot de passe"
        type="password"
        hint={PASSWORD_HINT}
        error={PASSWORD_ERROR}
      />,
    );

    expect(input).toHaveAccessibleDescription(PASSWORD_ERROR);
    expect(input).toBeInvalid();
  });

  it('can be focused but not changed when read only', async () => {
    const user = userEvent.setup();
    render(<TextField label="Fuseau horaire" readOnly value="Europe/Paris" />);

    await user.tab();
    await user.keyboard('UTC');

    expect(screen.getByLabelText('Fuseau horaire')).toHaveFocus();
    expect(screen.getByLabelText('Fuseau horaire')).toHaveValue('Europe/Paris');
  });

  it('leaves the tab order and ignores typing when disabled', async () => {
    const user = userEvent.setup();
    render(<TextField label="Adresse e-mail" disabled />);

    await user.tab();
    await user.type(screen.getByLabelText('Adresse e-mail'), 'camille');

    expect(screen.getByLabelText('Adresse e-mail')).toBeDisabled();
    expect(screen.getByLabelText('Adresse e-mail')).not.toHaveFocus();
    expect(screen.getByLabelText('Adresse e-mail')).toHaveValue('');
  });

  it('opens the picker of a date on a click anywhere in the field, after the onClick given', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    render(<TextField label="Date" type="date" onClick={() => calls.push('onClick')} />);
    const input = screen.getByLabelText('Date');
    Object.defineProperty(input, 'showPicker', { value: () => calls.push('showPicker') });

    await user.click(input);

    expect(calls).toEqual(['onClick', 'showPicker']);
  });

  it('leaves the picker closed when the onClick given prevents it', async () => {
    const user = userEvent.setup();
    const showPicker = vi.fn();
    render(
      <TextField
        label="Heure"
        type="time"
        onClick={(event) => {
          event.preventDefault();
        }}
      />,
    );
    const input = screen.getByLabelText('Heure');
    Object.defineProperty(input, 'showPicker', { value: showPicker });

    await user.click(input);

    expect(showPicker).not.toHaveBeenCalled();
  });

  it('opens no picker on a click in a text field', async () => {
    const user = userEvent.setup();
    const showPicker = vi.fn();
    render(<TextField label="Adresse e-mail" type="email" />);
    const input = screen.getByLabelText('Adresse e-mail');
    Object.defineProperty(input, 'showPicker', { value: showPicker });

    await user.click(input);

    expect(showPicker).not.toHaveBeenCalled();
  });

  it('gives its ref to the input, for form libraries', () => {
    const ref = createRef<HTMLInputElement>();
    render(<TextField label="Adresse e-mail" ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText('Adresse e-mail'));
  });
});
