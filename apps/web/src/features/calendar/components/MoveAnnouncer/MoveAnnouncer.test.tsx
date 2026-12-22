import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MoveAnnouncer } from './MoveAnnouncer';

describe('MoveAnnouncer', () => {
  it('is a polite live region, there before its first message', () => {
    const { container, rerender } = render(<MoveAnnouncer />);
    const region = container.firstElementChild;
    expect(region).toHaveAttribute('aria-live', 'polite');
    expect(region).toBeEmptyDOMElement();

    rerender(<MoveAnnouncer message="Déplacement abandonné." />);

    expect(screen.getByText('Déplacement abandonné.')).toBe(region);
  });
});
