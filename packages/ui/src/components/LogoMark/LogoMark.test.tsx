import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LogoMark } from './LogoMark';
import * as styles from './LogoMark.css';
import type { LogoMarkTone } from './utils';

/** Classes of the outline paths of a rendered mark. */
function frameClasses(container: HTMLElement): string[] {
  const classes = [...container.querySelectorAll('path')].map((path) => path.getAttribute('class'));
  return classes.filter((value): value is string => value !== null);
}

describe('LogoMark', () => {
  it('renders a decorative mark on the 32 px grid without props', () => {
    const { container } = render(<LogoMark />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('viewBox', '0 0 32 32');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('draws the outline for pages by default', () => {
    const { container } = render(<LogoMark />);

    expect(frameClasses(container)).toContain(styles.frame.default);
    expect(frameClasses(container)).not.toContain(styles.frame.nav);
  });

  it('draws the outline for the navigation bar with the nav tone', () => {
    const { container } = render(<LogoMark tone="nav" />);

    expect(frameClasses(container)).toContain(styles.frame.nav);
    expect(frameClasses(container)).not.toContain(styles.frame.default);
  });

  it('keeps the flame and rays in the signal styles whatever the tone', () => {
    const { container } = render(<LogoMark tone="nav" />);

    expect(container.querySelector('rect')).toHaveClass(styles.flame);
    expect(frameClasses(container)).toContain(styles.rays);
  });

  it('puts the light out when unlit: a muted flame and no rays', () => {
    const { container } = render(<LogoMark lit={false} />);

    expect(container.querySelector('rect')).toHaveClass(styles.unlitFlame);
    expect(container.querySelector('rect')).not.toHaveClass(styles.flame);
    expect(frameClasses(container)).not.toContain(styles.rays);
  });

  it.each([undefined, true, 'no', 0, null])('keeps the light on for lit=%j', (lit) => {
    const { container } = render(<LogoMark lit={lit as boolean} />);

    expect(container.querySelector('rect')).toHaveClass(styles.flame);
    expect(frameClasses(container)).toContain(styles.rays);
  });

  it('becomes an image with an accessible name when labelled', () => {
    render(<LogoMark label="  Fanal  " />);

    expect(screen.getByRole('img', { name: 'Fanal' })).toBeInTheDocument();
  });

  it.each(['', '   '])('stays decorative with the blank label %j', (label) => {
    const { container } = render(<LogoMark label={label} />);

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('falls back to the page outline for an unknown tone', () => {
    const { container } = render(<LogoMark tone={'neon' as LogoMarkTone} />);

    expect(frameClasses(container)).toContain(styles.frame.default);
  });

  it('passes the class name to the SVG', () => {
    const { container } = render(<LogoMark className="logo-size" />);

    expect(container.querySelector('svg')).toHaveClass('logo-size');
  });
});
