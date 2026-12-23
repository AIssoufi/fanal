import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef, type SyntheticEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { GoogleButton } from './GoogleButton';

describe('GoogleButton', () => {
  it('renders without props: the mark, then « Continuer avec Google », without violation', async () => {
    const { container } = render(<GoogleButton />);

    const button = screen.getByRole('button', { name: 'Continuer avec Google' });
    expect(button).toHaveTextContent('GContinuer avec Google');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).not.toHaveAttribute('form');
    expect(button).not.toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('G')).toHaveAttribute('aria-hidden', 'true');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('starts the sign-in on a click', async () => {
    const onClick = vi.fn();
    render(<GoogleButton onClick={onClick} />);

    await userEvent.click(screen.getByRole('button', { name: 'Continuer avec Google' }));

    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('waits while the sign-in starts, without the mark, and ignores a click', async () => {
    const onClick = vi.fn();
    render(<GoogleButton isStarting onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Connexion avec Google…' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByText('G')).toBeNull();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('sends the form that it names, from outside it', async () => {
    const onSubmit = vi.fn((event: SyntheticEvent<HTMLFormElement>) => {
      event.preventDefault();
    });
    render(
      <>
        <form id="reconnect" onSubmit={onSubmit} />
        <GoogleButton type="submit" form="reconnect" />
      </>,
    );

    const button = screen.getByRole('button', { name: 'Continuer avec Google' });
    expect(button).toHaveAttribute('type', 'submit');
    expect(button).toHaveAttribute('form', 'reconnect');
    await userEvent.click(button);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('does nothing while it is disabled', async () => {
    const onClick = vi.fn();
    render(<GoogleButton disabled onClick={onClick} />);

    const button = screen.getByRole('button', { name: 'Continuer avec Google' });
    expect(button).toBeDisabled();
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('is described by the message that it names', () => {
    render(
      <>
        <GoogleButton aria-describedby="refusal" />
        <p id="refusal">Connexion avec Google annulée.</p>
      </>,
    );

    expect(
      screen.getByRole('button', { name: 'Continuer avec Google' }),
    ).toHaveAccessibleDescription('Connexion avec Google annulée.');
  });

  it('hands its button to a reference, and takes the class it is given', () => {
    const ref = createRef<HTMLButtonElement>();
    render(<GoogleButton ref={ref} className="wide" />);

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Continuer avec Google' }));
    expect(ref.current).toHaveClass('wide');
  });
});
