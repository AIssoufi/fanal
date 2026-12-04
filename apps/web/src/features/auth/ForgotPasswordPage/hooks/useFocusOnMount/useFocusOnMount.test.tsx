import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useFocusOnMount } from './useFocusOnMount';

/** Props of {@link Title}. */
interface TitleProps {
  /** Whether the title takes the focus when it mounts. */
  shouldFocus?: boolean;
}

/**
 * Title that uses the hook, as a step does.
 *
 * @returns The title.
 */
function Title({ shouldFocus = false }: TitleProps) {
  const ref = useFocusOnMount<HTMLHeadingElement>(shouldFocus);
  return (
    <h1 ref={ref} tabIndex={-1}>
      Titre
    </h1>
  );
}

describe('useFocusOnMount', () => {
  it('focuses the element when it mounts, when asked', () => {
    render(<Title shouldFocus />);

    expect(screen.getByRole('heading')).toHaveFocus();
  });

  it('leaves the focus where it is when not asked', () => {
    render(<Title />);

    expect(screen.getByRole('heading')).not.toHaveFocus();
    expect(document.body).toHaveFocus();
  });

  it('does not take the focus back when asked after the mount', () => {
    const { rerender } = render(
      <>
        <Title />
        <button type="button">Ailleurs</button>
      </>,
    );
    screen.getByRole('button').focus();

    rerender(
      <>
        <Title shouldFocus />
        <button type="button">Ailleurs</button>
      </>,
    );

    expect(screen.getByRole('button')).toHaveFocus();
  });

  it('does nothing when the element is not rendered', () => {
    /**
     * Component that asks for the focus but renders no element.
     *
     * @returns Nothing.
     */
    function Nothing() {
      useFocusOnMount<HTMLElement>(true);
      return null;
    }

    expect(() => render(<Nothing />)).not.toThrow();
  });
});
