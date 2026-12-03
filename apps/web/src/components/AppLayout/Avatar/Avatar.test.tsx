import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Avatar } from './Avatar';
import { avatarRecipe } from './Avatar.css';

describe('Avatar', () => {
  it('renders nothing without a name', () => {
    const { container } = render(<Avatar />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing for a blank name', () => {
    const { container } = render(<Avatar name="   " />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the initials, hidden from screen readers', () => {
    const { container } = render(<Avatar name="Maison Lumen" />);

    expect(container.firstElementChild).toHaveTextContent(/^ML$/);
    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.firstElementChild).toHaveClass(avatarRecipe.classNames.variants.size.md);
  });

  it('applies the large size and an extra class', () => {
    const { container } = render(<Avatar name="Camille Roux" size="lg" className="extra" />);

    expect(container.firstElementChild).toHaveClass(
      avatarRecipe.classNames.variants.size.lg,
      'extra',
    );
  });
});
