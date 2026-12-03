import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { SignalIllustration } from './SignalIllustration';
import * as styles from './SignalIllustration.css';

describe('SignalIllustration', () => {
  it('draws a decorative light and its two waves on a 72 px grid', () => {
    const { container } = render(<SignalIllustration />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('viewBox', '0 0 72 72');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('circle')).toHaveClass(styles.light);
    expect(
      [...container.querySelectorAll('path')].map((path) => path.getAttribute('class')),
    ).toEqual([styles.innerWave, styles.outerWave]);
  });
});
