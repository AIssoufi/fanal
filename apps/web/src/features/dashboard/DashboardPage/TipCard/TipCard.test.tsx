import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { TipCard } from './TipCard';

/** Tip of the Dashboard mockup. */
const TIP =
  'Aucune publication n’est prévue le week-end du 12 décembre. Une vidéo courte sur TikTok le samedi garderait le fil actif.';

describe('TipCard', () => {
  it('shows the tip under « Conseil »', async () => {
    const { container } = render(<TipCard text={TIP} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Conseil' })).toBeInTheDocument();
    expect(screen.getByText(TIP)).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([[undefined], [''], ['  ']])('renders nothing for %j', (text) => {
    const { container } = render(<TipCard text={text} />);

    expect(container).toBeEmptyDOMElement();
  });
  it('keeps its own class beside the one it is given', () => {
    const { container } = render(<TipCard text={TIP} className="desktop" />);

    const card = container.querySelector('section');
    expect(card).toHaveClass('desktop');
    expect(card?.classList.length).toBeGreaterThan(2);
  });
});
