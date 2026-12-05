import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StepProgress } from './StepProgress';
import * as styles from './StepProgress.css';

/**
 * Reads the bars of the progress.
 *
 * @param container Element that holds the progress.
 * @returns Whether each bar is reached.
 */
function readBars(container: HTMLElement): boolean[] {
  const progress = container.firstElementChild;
  return [...(progress?.children ?? [])].map((bar) => bar.className === styles.bar.reached);
}

describe('StepProgress', () => {
  it('fills the bars of the steps reached', () => {
    const { container } = render(<StepProgress reached={1} total={2} />);

    expect(readBars(container)).toEqual([true, false]);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });

  it.each([
    [0, [false, false]],
    [2, [true, true]],
    [3, [true, true]],
    [-1, [false, false]],
  ])('fills %i steps reached', (reached, bars) => {
    const { container } = render(<StepProgress reached={reached} total={2} />);

    expect(readBars(container)).toEqual(bars);
  });

  it.each([0, -2, 1.5, Number.NaN])('draws one bar for a total of %d', (total) => {
    const { container } = render(<StepProgress reached={1} total={total} />);

    expect(readBars(container)).toEqual([true]);
  });

  it('draws one empty bar without props', () => {
    const { container } = render(<StepProgress />);

    expect(readBars(container)).toEqual([false]);
  });
});
