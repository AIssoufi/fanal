import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { HeldCard } from './HeldCard';
import { refusedCard } from './HeldCard.css';

describe('HeldCard', () => {
  it('renders nothing without a post', () => {
    const { container } = render(<HeldCard line="Samedi 5 décembre à 12 h 00" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the title and the date aimed at', () => {
    const { container } = render(
      <HeldCard entry={{ title: 'Portrait de verrier' }} line="Samedi 5 décembre à 12 h 00" />,
    );

    expect(screen.getByText('Portrait de verrier')).toBeInTheDocument();
    expect(screen.getByText('Samedi 5 décembre à 12 h 00')).toBeInTheDocument();
    expect(container.querySelector('svg')).toBeNull();
    expect(container.querySelector(`.${refusedCard}`)).toBeNull();
  });

  it('tells a refusal by an icon and its reason, not by its color alone', () => {
    const { container } = render(
      <HeldCard entry={{ title: '' }} line="Mercredi 2 décembre, jour passé" isRefused />,
    );

    expect(container.querySelector(`.${refusedCard} svg`)).not.toBeNull();
    expect(screen.getByText('Mercredi 2 décembre, jour passé')).toBeInTheDocument();
  });
});
