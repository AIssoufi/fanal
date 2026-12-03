import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { Network } from '../../constants/networks';
import { CharCounter } from './CharCounter';
import { counterRecipe } from './CharCounter.css';

describe('CharCounter', () => {
  it('renders nothing without a network', () => {
    const { container } = render(<CharCounter count={12} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing for an unknown network', () => {
    const { container } = render(<CharCounter network={'instagram' as Network} count={12} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('counts against the limit of the network, thousands grouped', () => {
    const { container } = render(<CharCounter network="linkedin" count={212} />);

    expect(container.firstElementChild).toHaveTextContent(/^LinkedIn212 \/ 3\s000$/);
    expect(container.firstElementChild).toHaveClass(counterRecipe.classNames.variants.over.false);
  });

  it('stays in its normal look at the limit itself', () => {
    const { container } = render(<CharCounter network="x" count={280} />);

    expect(container.firstElementChild).toHaveClass(counterRecipe.classNames.variants.over.false);
    expect(screen.queryByText(/dépasse/)).toBeNull();
  });

  it('turns to danger past the limit and explains it to screen readers', () => {
    const { container } = render(<CharCounter network="x" count={292} />);

    expect(container.firstElementChild).toHaveClass(counterRecipe.classNames.variants.over.true);
    expect(
      screen.getByText('Ce texte dépasse de 12 caractères la limite de X.'),
    ).toBeInTheDocument();
  });

  it('uses the limit it is given in place of the network one', () => {
    const { container } = render(<CharCounter network="x" count={150} limit={140} />);

    expect(container.firstElementChild).toHaveTextContent('150 / 140');
    expect(container.firstElementChild).toHaveClass(counterRecipe.classNames.variants.over.true);
  });

  it.each([undefined, -4, Number.NaN])('counts %j characters as 0', (count) => {
    const { container } = render(<CharCounter network="x" count={count} />);

    expect(container.firstElementChild).toHaveTextContent(/^X0 \/ 280$/);
  });
});
