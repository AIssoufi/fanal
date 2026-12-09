import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { GoogleMark } from './GoogleMark';

describe('GoogleMark', () => {
  it('draws the « G » of Google, hidden from screen readers', () => {
    const { container } = render(<GoogleMark />);

    const mark = container.querySelector('span');
    expect(mark).toHaveTextContent('G');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
  });

  it('adds the class it is given, to place it', () => {
    const { container } = render(<GoogleMark className="spaced" />);

    expect(container.querySelector('span')).toHaveClass('spaced');
  });

  it('keeps a single class without one', () => {
    const { container } = render(<GoogleMark className="" />);

    expect(container.querySelector('span')?.className.split(' ')).toHaveLength(1);
  });
});
