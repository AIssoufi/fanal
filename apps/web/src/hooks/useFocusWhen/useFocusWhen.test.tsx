import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFocusWhen } from './useFocusWhen';

/** Props of {@link Field}. */
interface FieldProps {
  /** Whether the field takes the focus. */
  isShown?: boolean;
  /** Whether the field is rendered at all. */
  hasInput?: boolean;
}

/**
 * Field that uses the hook, next to another button.
 *
 * @returns The field and the button.
 */
function Field({ isShown = false, hasInput = true }: FieldProps) {
  const ref = useFocusWhen<HTMLInputElement>(isShown);
  return (
    <>
      {hasInput && <input ref={ref} aria-label="Adresse" />}
      <button type="button">Ailleurs</button>
    </>
  );
}

describe('useFocusWhen', () => {
  it('focuses the element when it mounts shown', () => {
    render(<Field isShown />);

    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('leaves the focus where it is while hidden', () => {
    render(<Field />);

    expect(document.body).toHaveFocus();
  });

  it('focuses the element when the condition turns true, and only then', () => {
    const { rerender } = render(<Field />);

    rerender(<Field isShown />);
    expect(screen.getByRole('textbox')).toHaveFocus();

    screen.getByRole('button').focus();
    rerender(<Field isShown />);
    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('focuses the element again each time it is shown again', () => {
    const { rerender } = render(<Field isShown />);
    screen.getByRole('button').focus();

    rerender(<Field />);
    expect(screen.getByRole('button')).toHaveFocus();
    rerender(<Field isShown />);

    expect(screen.getByRole('textbox')).toHaveFocus();
  });

  it('does nothing without an element', () => {
    render(<Field isShown hasInput={false} />);

    expect(document.body).toHaveFocus();
  });
});
