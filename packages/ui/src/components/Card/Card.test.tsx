import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Card } from './Card';
import * as styles from './Card.css';
import { CARD_TONES } from './constants';
import type { CardHeadingLevel, CardTone } from './types';

describe('Card', () => {
  it('renders an empty section without any prop', () => {
    const { container } = render(<Card />);

    expect(container.querySelector('section')).toBeEmptyDOMElement();
  });

  it('heads the section with its title and its meta', () => {
    render(
      <Card title="Programmation" meta="Europe/Paris">
        <p>Sera publiée le jeudi 10 décembre à 09 h 30 sur 3 comptes.</p>
      </Card>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Programmation' })).toBeInTheDocument();
    expect(screen.getByText('Europe/Paris')).toHaveClass(styles.meta);
    expect(screen.getByText(/Sera publiée/)).toBeInTheDocument();
  });

  it('uses a third level heading inside another section', () => {
    render(<Card title="Programmation" headingLevel={3} />);

    expect(screen.getByRole('heading', { level: 3, name: 'Programmation' })).toBeInTheDocument();
  });

  it('falls back to a second level heading for an unknown level', () => {
    render(<Card title="Programmation" headingLevel={7 as CardHeadingLevel} />);

    expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument();
  });

  it('leaves out the heading of a blank title but keeps the meta', () => {
    render(<Card title="  " meta="Europe/Paris" />);

    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('Europe/Paris')).toBeInTheDocument();
  });

  it.each(CARD_TONES)('applies the "%s" tone', (tone) => {
    const { container } = render(<Card tone={tone} />);

    expect(container.firstElementChild).toHaveClass(
      styles.cardRecipe.classNames.variants.tone[tone],
    );
  });

  it('keeps the default look of the base for an unknown tone', () => {
    const { container } = render(<Card tone={'loud' as CardTone} className="custom" />);

    const card = container.firstElementChild;
    expect(card).toHaveClass(styles.cardRecipe.classNames.base, 'custom');
    expect(card).not.toHaveClass(styles.cardRecipe.classNames.variants.tone.nav);
  });
});
