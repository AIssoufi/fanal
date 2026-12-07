import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DocIcon, type DocIconName } from './DocIcon';

describe('DocIcon', () => {
  it.each<[DocIconName, string]>([
    ['arrowRight', '2'],
    ['externalLink', '2'],
    ['code', '2'],
    ['copy', '2'],
    ['token', '1.8'],
    ['accessibility', '1.8'],
    ['document', '1.8'],
  ])('draws %s on the grid of the kit, hidden from assistive technologies', (name, strokeWidth) => {
    const { container } = render(<DocIcon name={name} className="icon" />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('stroke-width', strokeWidth);
    expect(svg).toHaveClass('icon');
    expect(svg?.childElementCount).toBeGreaterThan(0);
  });

  it('renders nothing without a name or with an unknown one', () => {
    const { container } = render(
      <>
        <DocIcon />
        <DocIcon name={'rocket' as DocIconName} />
      </>,
    );

    expect(container).toBeEmptyDOMElement();
  });
});
