import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Spinner } from './Spinner';
import { spinner } from './Spinner.css';

describe('Spinner', () => {
  it('renders a decorative mark without props', () => {
    const { container } = render(<Spinner />);

    const mark = container.querySelector('svg');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('focusable', 'false');
    expect(mark).toHaveClass(spinner);
  });

  it('draws a faint circle under a turning arc, in the color of the text', () => {
    const { container } = render(<Spinner />);

    expect(container.querySelector('svg')).toHaveAttribute('stroke', 'currentColor');
    expect(container.querySelector('circle')).toHaveAttribute('opacity', '0.25');
    expect(container.querySelector('path')).toHaveAttribute('d', 'M21 12a9 9 0 0 0-9-9');
  });

  it.each(['custom', ''])('adds the class %j to its own', (className) => {
    const { container } = render(<Spinner className={className} />);

    const classes = container.querySelector('svg')?.getAttribute('class')?.split(' ');
    expect(classes).toEqual(className ? [spinner, className] : [spinner]);
  });
});
