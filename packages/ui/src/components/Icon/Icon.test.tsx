import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { Icon } from './Icon';
import type { IconName } from './types';
import { ICON_NAMES } from './utils';

describe('Icon', () => {
  it('renders nothing without props', () => {
    const { container } = render(<Icon />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each(ICON_NAMES)('draws "%s" on the 24 px grid in the current color', (name) => {
    const { container } = render(<Icon name={name} />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg?.childElementCount).toBeGreaterThan(0);
  });

  it('is decorative by default', () => {
    const { container } = render(<Icon name="plus" />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('becomes an image with an accessible name when labelled', () => {
    render(<Icon name="close" label="Fermer" />);

    const image = screen.getByRole('img', { name: 'Fermer' });
    expect(image).not.toHaveAttribute('aria-hidden');
  });

  it('trims the label', () => {
    render(<Icon name="close" label="  Fermer  " />);

    expect(screen.getByRole('img', { name: 'Fermer' })).toBeInTheDocument();
  });

  it.each(['', '   '])('stays decorative with the blank label %j', (label) => {
    const { container } = render(<Icon name="close" label={label} />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('svg')).not.toHaveAttribute('aria-label');
  });

  it.each(['toString', 'unknown', ''])('renders nothing for the unknown name %j', (name) => {
    const { container } = render(<Icon name={name as IconName} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('passes the class name to the SVG', () => {
    const { container } = render(<Icon name="check" className="icon-size" />);

    expect(container.querySelector('svg')).toHaveClass('icon-size');
  });
});
