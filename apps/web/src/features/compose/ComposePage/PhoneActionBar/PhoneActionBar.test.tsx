import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { PhoneActionBar } from './PhoneActionBar';

describe('PhoneActionBar', () => {
  it('runs the action of its button', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    const { container } = render(
      <PhoneActionBar label="Programmer sur 3 comptes" onAction={onAction} />,
    );

    await user.click(screen.getByRole('button', { name: 'Programmer sur 3 comptes' }));

    expect(onAction).toHaveBeenCalledTimes(1);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('keeps its button waiting while disabled', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();
    render(<PhoneActionBar label="Programmer" disabled onAction={onAction} />);

    await user.click(screen.getByRole('button', { name: 'Programmer' }));

    expect(screen.getByRole('button', { name: 'Programmer' })).toBeDisabled();
    expect(onAction).not.toHaveBeenCalled();
  });

  it.each([undefined, '', '   '])('renders nothing for the label %j', (label) => {
    const { container } = render(<PhoneActionBar label={label} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('writes a sentence under its button, which describes it', async () => {
    const { container } = render(
      <PhoneActionBar
        label="Soumettre pour validation"
        note="Un administrateur relira cette publication avant son envoi."
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Soumettre pour validation' }),
    ).toHaveAccessibleDescription('Un administrateur relira cette publication avant son envoi.');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([undefined, '', '  '])('leaves out the sentence %j', (note) => {
    const { container } = render(<PhoneActionBar label="Programmer" note={note} />);

    expect(container.querySelector('p')).toBeNull();
    expect(screen.getByRole('button', { name: 'Programmer' })).not.toHaveAttribute(
      'aria-describedby',
    );
  });

  it('lets its button be pressed without an action', async () => {
    const user = userEvent.setup();
    render(<PhoneActionBar label="Programmer" />);

    await user.click(screen.getByRole('button', { name: 'Programmer' }));

    expect(screen.getByRole('button', { name: 'Programmer' })).toBeEnabled();
  });
});
