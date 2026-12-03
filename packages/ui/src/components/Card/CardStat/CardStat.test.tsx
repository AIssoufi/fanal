import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import * as cardStyles from '../Card.css';
import { CardStat } from './CardStat';

describe('CardStat', () => {
  it('renders nothing without value nor label', () => {
    const { container } = render(<CardStat />);

    expect(container).toBeEmptyDOMElement();
  });

  it('draws the figure, then its label', () => {
    const { container } = render(<CardStat value={12} label="Programmées ce mois" />);

    expect(container).toHaveTextContent('12Programmées ce mois');
    expect(screen.getByText('12')).toHaveClass(cardStyles.stat);
    expect(screen.getByText('Programmées ce mois')).toHaveClass(cardStyles.meta);
  });

  it('draws a zero figure', () => {
    render(<CardStat value={0} label="Programmées ce mois" />);

    expect(screen.getByText('0')).toHaveClass(cardStyles.stat);
  });
});
