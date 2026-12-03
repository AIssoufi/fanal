import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CharMeter } from './CharMeter';
import { barRecipe, valueRecipe } from './CharMeter.css';

/** Renders a meter and returns its bar and its value. */
function renderMeter(props: Parameters<typeof CharMeter>[0]) {
  const { container } = render(<CharMeter {...props} />);
  const bar = container.querySelector<HTMLElement>('[aria-hidden="true"] > div');
  const value = container.querySelector('span');
  return { bar, value };
}

describe('CharMeter', () => {
  it('renders an empty gauge without any prop', () => {
    const { bar, value } = renderMeter({});

    expect(bar).toHaveStyle({ width: '0%' });
    expect(value).toHaveTextContent(/^0$/);
  });

  it('fills the gauge with the share of the limit', () => {
    const { bar, value } = renderMeter({ count: 112, limit: 280 });

    expect(bar).toHaveStyle({ width: '40%' });
    expect(bar).toHaveClass(barRecipe.classNames.variants.level.ok);
    expect(value).toHaveTextContent('112 / 280');
  });

  it('takes the limit of the network when none is given', () => {
    const { value } = renderMeter({ count: 112, network: 'x' });

    expect(value).toHaveTextContent('112 / 280');
  });

  it('turns to warning past 90 % of the limit', () => {
    const { bar } = renderMeter({ count: 261, limit: 280 });

    expect(bar).toHaveClass(barRecipe.classNames.variants.level.near);
  });

  it('turns to danger past the limit, full, and explains it to screen readers', () => {
    const { bar, value } = renderMeter({ count: 292, network: 'x' });

    expect(bar).toHaveStyle({ width: '100%' });
    expect(bar).toHaveClass(barRecipe.classNames.variants.level.over);
    expect(value).toHaveClass(valueRecipe.classNames.variants.level.over);
    expect(
      screen.getByText('Ce texte dépasse de 12 caractères la limite de X.'),
    ).toBeInTheDocument();
  });

  it('keeps the gauge out of the accessibility tree', () => {
    const { container } = render(<CharMeter count={112} limit={280} />);

    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });
});
