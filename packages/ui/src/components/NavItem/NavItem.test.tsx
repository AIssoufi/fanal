import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { createRef, type MouseEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { NavItem } from './NavItem';
import * as styles from './NavItem.css';

describe('NavItem', () => {
  it('renders an empty anchor without any prop', () => {
    const { container } = render(<NavItem />);

    const anchor = container.querySelector('a');
    expect(anchor).toBeEmptyDOMElement();
    expect(anchor).not.toHaveAttribute('aria-current');
  });

  it('is a link named by its label, reached with Tab and followed with Enter', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn((event: MouseEvent) => {
      event.preventDefault();
    });
    render(
      <NavItem href="/calendar" onClick={onClick}>
        Calendrier
      </NavItem>,
    );

    await user.tab();
    await user.keyboard('{Enter}');

    const link = screen.getByRole('link', { name: 'Calendrier' });
    expect(link).toHaveFocus();
    expect(link).toHaveAttribute('href', '/calendar');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('marks the current page', () => {
    render(
      <NavItem href="/calendar" current>
        Calendrier
      </NavItem>,
    );

    expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'page');
  });

  it('keeps the aria-current a router sets', () => {
    render(
      <NavItem href="/calendar" aria-current="page">
        Calendrier
      </NavItem>,
    );

    expect(screen.getByRole('link')).toHaveAttribute('aria-current', 'page');
  });

  it('shows its count, zero included, inside its name', () => {
    const { rerender } = render(
      <NavItem href="/drafts" count={4}>
        Brouillons
      </NavItem>,
    );

    expect(screen.getByText('4')).toHaveClass(styles.count);
    expect(screen.getByRole('link')).toHaveAccessibleName('Brouillons 4');

    rerender(
      <NavItem href="/drafts" count={0}>
        Brouillons
      </NavItem>,
    );

    expect(screen.getByText('0')).toHaveClass(styles.count);
  });

  it.each([-1, 2.5, Number.NaN])('hides the count %j', (count) => {
    render(
      <NavItem href="/drafts" count={count}>
        Brouillons
      </NavItem>,
    );

    expect(screen.getByRole('link')).toHaveTextContent(/^Brouillons$/);
  });

  it('gives its ref to the anchor and adds its class, for router links', () => {
    const ref = createRef<HTMLAnchorElement>();
    render(
      <NavItem href="/stats" ref={ref} className="custom">
        Statistiques
      </NavItem>,
    );

    expect(ref.current).toBe(screen.getByRole('link'));
    expect(ref.current).toHaveClass(styles.item, 'custom');
  });
});
