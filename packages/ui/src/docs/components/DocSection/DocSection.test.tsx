import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DocSection, type DocSectionSpacing } from './DocSection';
import * as styles from './DocSection.css';

describe('DocSection', () => {
  it('shows the title, the sentence and the content', () => {
    render(
      <DocSection title="Commencer" lede="Trois étapes.">
        <p>Cartes</p>
      </DocSection>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Commencer' })).toBeInTheDocument();
    expect(screen.getByText('Trois étapes.')).toBeInTheDocument();
    expect(screen.getByText('Cartes')).toBeInTheDocument();
  });

  it('keeps the regular room by default and takes the tight one when asked', () => {
    const { container, rerender } = render(<DocSection title="Variantes" />);
    expect(container.querySelector('section')).toHaveClass(styles.section.regular);

    rerender(<DocSection title="Variantes" spacing="tight" />);
    expect(container.querySelector('section')).toHaveClass(styles.section.tight);
  });

  it('takes the regular room for an unknown spacing', () => {
    const { container } = render(
      <DocSection title="Variantes" spacing={'wide' as DocSectionSpacing} />,
    );

    expect(container.querySelector('section')).toHaveClass(styles.section.regular);
  });

  it('renders without props', () => {
    const { container } = render(<DocSection />);

    expect(screen.queryByRole('heading')).toBeNull();
    expect(container.querySelector('section')).toBeInTheDocument();
  });
});
