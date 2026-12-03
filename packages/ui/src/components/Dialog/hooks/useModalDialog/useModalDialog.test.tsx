import { render } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it } from 'vitest';

import { useModalDialog } from './useModalDialog';

/** A bare dialog driven by the hook. */
function TestDialog({ open }: { open: boolean }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useModalDialog({ dialogRef, open });
  return <dialog ref={dialogRef} />;
}

describe('useModalDialog', () => {
  it('leaves the dialog closed while it should be', () => {
    const { container } = render(<TestDialog open={false} />);

    expect(container.querySelector('dialog')).not.toHaveAttribute('open');
  });

  it('opens the dialog, then closes it, as the state changes', () => {
    const { container, rerender } = render(<TestDialog open />);
    const dialog = container.querySelector('dialog');

    expect(dialog).toHaveAttribute('open');

    rerender(<TestDialog open={false} />);

    expect(dialog).not.toHaveAttribute('open');
  });

  it('keeps an open dialog open across renders', () => {
    const { container, rerender } = render(<TestDialog open />);

    rerender(<TestDialog open />);

    expect(container.querySelector('dialog')).toHaveAttribute('open');
  });

  it('closes the dialog when the component goes away', () => {
    const { container, unmount } = render(<TestDialog open />);
    const dialog = container.querySelector('dialog');

    unmount();

    expect(dialog).not.toHaveAttribute('open');
  });
});
