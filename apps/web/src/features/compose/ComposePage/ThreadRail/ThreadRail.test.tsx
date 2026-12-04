import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ThreadRail } from './ThreadRail';

describe('ThreadRail', () => {
  it('renders the first number without props, hidden, without line', () => {
    const { container, queryByTestId } = render(<ThreadRail />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container).toHaveTextContent('1');
    expect(queryByTestId('thread-line')).toBeNull();
  });

  it('draws the line down to a next message', () => {
    const { container, getByTestId } = render(<ThreadRail number={3} hasNext />);

    expect(container).toHaveTextContent('3');
    expect(getByTestId('thread-line')).toBeInTheDocument();
  });

  it('shows 1 for a number that is not one', () => {
    for (const number of [0, -2, 1.5, Number.NaN]) {
      const { container, unmount } = render(<ThreadRail number={number} />);

      expect(container).toHaveTextContent('1');
      unmount();
    }
  });
});
