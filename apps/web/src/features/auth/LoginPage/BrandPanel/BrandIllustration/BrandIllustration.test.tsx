import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BrandIllustration } from './BrandIllustration';

describe('BrandIllustration', () => {
  it('draws the light, its three waves and the post, hidden from assistive technologies', () => {
    const { container } = render(<BrandIllustration />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('viewBox', '0 0 360 240');
    expect(container.querySelectorAll('path')).toHaveLength(3);
    expect(container.querySelectorAll('rect')).toHaveLength(3);
  });
});
