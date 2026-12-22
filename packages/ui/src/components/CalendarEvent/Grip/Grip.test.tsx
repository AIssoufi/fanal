import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Grip } from './Grip';

describe('Grip', () => {
  it('draws six dots that screen readers and the keyboard skip', () => {
    const { container } = render(<Grip className="place" />);

    const grip = container.querySelector('svg');
    expect(container.querySelectorAll('circle')).toHaveLength(6);
    expect(grip).toHaveAttribute('aria-hidden', 'true');
    expect(grip).toHaveAttribute('focusable', 'false');
    expect(grip).toHaveClass('place');
    expect(grip).toHaveAttribute('width', '8');
    expect(grip).toHaveAttribute('viewBox', '0 0 10 14');
  });
});
