import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { useScrollIntoView } from './useScrollIntoView';

/** What the message shows, compared by identity. */
interface Refusal {
  /** Text of the message. */
  text: string;
}

/** Props of {@link Message}. */
interface MessageProps {
  /** What the message shows; nothing scrolls without it. */
  refusal?: Refusal;
  /** Whether the message is rendered at all. */
  hasMessage?: boolean;
}

/** Message that uses the hook. */
function Message({ refusal, hasMessage = true }: MessageProps) {
  const ref = useScrollIntoView<HTMLParagraphElement>(refusal);
  return hasMessage ? (
    <p ref={ref} role="alert">
      {refusal?.text}
    </p>
  ) : null;
}

describe('useScrollIntoView', () => {
  const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');

  beforeEach(() => {
    scrollIntoView.mockClear();
  });

  it('brings the element into view, moving the page as little as it can', () => {
    render(<Message refusal={{ text: 'Refusé' }} />);

    expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' });
    expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole('alert')]);
  });

  it('scrolls nothing while the element shows nothing', () => {
    const { rerender } = render(<Message />);
    rerender(<Message />);

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls again for another message, even with the same text, and only then', () => {
    const refusal = { text: 'Refusé' };
    const { rerender } = render(<Message refusal={refusal} />);

    rerender(<Message refusal={refusal} />);
    expect(scrollIntoView).toHaveBeenCalledOnce();

    rerender(<Message refusal={{ ...refusal }} />);
    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it('does nothing without an element', () => {
    expect(() => render(<Message refusal={{ text: 'Refusé' }} hasMessage={false} />)).not.toThrow();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });
});
