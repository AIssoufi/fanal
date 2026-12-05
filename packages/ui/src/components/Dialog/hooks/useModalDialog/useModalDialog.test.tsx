import { render } from '@testing-library/react';
import { StrictMode, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { useModalDialog } from './useModalDialog';

/** Props of {@link TestDialog}. */
interface TestDialogProps {
  /** Whether the dialog should be open. */
  open: boolean;
  /** Called on each `close` event, with whether the hook made it. */
  onNativeClose?: (isOwn: boolean) => void;
}

/** A bare dialog driven by the hook. */
function TestDialog({ open, onNativeClose }: TestDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const { isOwnClose } = useModalDialog({ dialogRef, open });
  return <dialog ref={dialogRef} onClose={() => onNativeClose?.(isOwnClose())} />;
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

  it('tells its own closes apart from those of the browser', () => {
    const onNativeClose = vi.fn();
    const { container, rerender } = render(<TestDialog open onNativeClose={onNativeClose} />);
    const dialog = container.querySelector('dialog');

    dialog?.close();
    rerender(<TestDialog open={false} onNativeClose={onNativeClose} />);
    rerender(<TestDialog open onNativeClose={onNativeClose} />);
    rerender(<TestDialog open={false} onNativeClose={onNativeClose} />);

    expect(onNativeClose.mock.calls).toEqual([[false], [true]]);
  });

  it('forgets its own close once told, so that the next close of the browser counts', () => {
    const onNativeClose = vi.fn();
    const { container, rerender } = render(<TestDialog open onNativeClose={onNativeClose} />);
    rerender(<TestDialog open={false} onNativeClose={onNativeClose} />);
    rerender(<TestDialog open onNativeClose={onNativeClose} />);

    container.querySelector('dialog')?.close();

    expect(onNativeClose.mock.calls).toEqual([[true], [false]]);
  });

  it('keeps a dialog that mounts open open in strict mode, its closes all its own', () => {
    const onNativeClose = vi.fn();
    const { container } = render(
      <StrictMode>
        <TestDialog open onNativeClose={onNativeClose} />
      </StrictMode>,
    );

    expect(container.querySelector('dialog')).toHaveAttribute('open');
    expect(onNativeClose.mock.calls).toEqual([[true]]);
  });
});
