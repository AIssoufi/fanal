import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ArrowOutline } from './ArrowOutline';

describe('ArrowOutline', () => {
  it('draws an outline of a hundred parts, hidden from screen readers', () => {
    const { container } = render(<ArrowOutline />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('rect')).toHaveAttribute('pathLength', '100');
  });
});
