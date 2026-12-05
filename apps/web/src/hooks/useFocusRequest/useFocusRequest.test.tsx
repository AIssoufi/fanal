import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';

import { useFocusRequest } from './useFocusRequest';

/**
 * Field that a button shows and focuses, as a slot removed shows the time of a new one.
 *
 * @returns The button, and the field once shown.
 */
function Field() {
  const { ref, requestFocus } = useFocusRequest<HTMLInputElement>();
  const [isShown, setIsShown] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => {
          setIsShown(true);
          requestFocus();
        }}
      >
        Montrer
      </button>
      <button type="button" onClick={requestFocus}>
        Focaliser
      </button>
      {isShown && <input ref={ref} aria-label="Heure" />}
    </>
  );
}

describe('useFocusRequest', () => {
  it('leaves the focus where it is until a request', () => {
    render(<Field />);

    expect(document.body).toHaveFocus();
  });

  it('focuses an element that the same change shows', async () => {
    const user = userEvent.setup();
    render(<Field />);

    await user.click(screen.getByRole('button', { name: 'Montrer' }));

    expect(screen.getByRole('textbox', { name: 'Heure' })).toHaveFocus();
  });

  it('focuses the element again on each request', async () => {
    const user = userEvent.setup();
    render(<Field />);
    await user.click(screen.getByRole('button', { name: 'Montrer' }));

    await user.click(screen.getByRole('button', { name: 'Focaliser' }));

    expect(screen.getByRole('textbox', { name: 'Heure' })).toHaveFocus();
  });

  it('does nothing when the element is not there', async () => {
    const user = userEvent.setup();
    render(<Field />);

    await user.click(screen.getByRole('button', { name: 'Focaliser' }));

    expect(screen.getByRole('button', { name: 'Focaliser' })).toHaveFocus();
    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
