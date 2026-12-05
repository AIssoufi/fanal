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

  it('draws another member in the list size and the tint', () => {
    const { container } = render(<Avatar name="Hugo Martin" size="list" tone="tint" />);

    expect(container.firstElementChild).toHaveClass(
      avatarRecipe.classNames.variants.size.list,
      avatarRecipe.classNames.variants.tone.tint,
    );
  });

  it('draws the author of a post to review in the small size', () => {
    const { container } = render(<Avatar name="Hugo Martin" size="sm" tone="tint" />);

    expect(container.firstElementChild).toHaveClass(
      avatarRecipe.classNames.variants.size.sm,
      avatarRecipe.classNames.variants.tone.tint,
    );
    expect(container.firstElementChild).toHaveTextContent('HM');
  });

  it('draws a workspace in a rounded square', () => {
    const { container } = render(<Avatar name="Maison Lumen" size="lg" shape="square" />);

    expect(container.firstElementChild).toHaveClass(
      avatarRecipe.classNames.variants.shape.square,
      avatarRecipe.classNames.variants.size.lg,
    );
    expect(container.firstElementChild).toHaveTextContent('ML');
  });

  it('falls back to the medium size, the signal and the circle for unknown values', () => {
    const { container } = render(
      <Avatar
        name="Hugo Martin"
        size={'xl' as 'md'}
        tone={'rouge' as 'tint'}
        shape={'ovale' as 'circle'}
      />,
    );

    expect(container.firstElementChild).toHaveClass(
      avatarRecipe.classNames.variants.size.md,
      avatarRecipe.classNames.variants.tone.signal,
      avatarRecipe.classNames.variants.shape.circle,
    );
  });
});
