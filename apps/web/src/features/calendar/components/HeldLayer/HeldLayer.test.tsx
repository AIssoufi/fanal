import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HeldLayer } from './HeldLayer';
import { refusedLayer } from './HeldLayer.css';

describe('HeldLayer', () => {
  it('holds the card, hidden from screen readers, at the top left corner by default', () => {
    const { container } = render(<HeldLayer>Portrait de verrier</HeldLayer>);

    const layer = container.firstElementChild;
    expect(layer).toHaveAttribute('aria-hidden', 'true');
    expect(layer).not.toHaveClass(refusedLayer);
    expect(screen.getByText('Portrait de verrier')).toHaveStyle({ left: '0px', top: '0px' });
  });

  it('places the card, and shows a refusal by its cursor', () => {
    const { container } = render(
      <HeldLayer place={{ left: 40, top: 60, width: 96, height: 52 }} isRefused>
        Portrait
      </HeldLayer>,
    );

    expect(container.firstElementChild).toHaveClass(refusedLayer);
    expect(screen.getByText('Portrait')).toHaveStyle({
      left: '40px',
      top: '60px',
      width: '96px',
      height: '52px',
    });
  });
});
