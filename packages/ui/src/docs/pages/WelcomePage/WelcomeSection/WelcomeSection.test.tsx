import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { WelcomeSection } from './WelcomeSection';

describe('WelcomeSection', () => {
  it('shows the title, the sentence and the cards', () => {
    render(
      <WelcomeSection title="Commencer" lede="Trois étapes.">
        <p>Cartes</p>
      </WelcomeSection>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Commencer' })).toBeInTheDocument();
    expect(screen.getByText('Trois étapes.')).toBeInTheDocument();
    expect(screen.getByText('Cartes')).toBeInTheDocument();
  });

  it('renders without props', () => {
    const { container } = render(<WelcomeSection />);

    expect(screen.queryByRole('heading')).toBeNull();
    expect(container.querySelector('section')).toBeInTheDocument();
  });
});
