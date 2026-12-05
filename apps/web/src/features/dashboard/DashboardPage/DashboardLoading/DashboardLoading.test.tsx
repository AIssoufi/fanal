import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { DashboardLoading } from './DashboardLoading';

describe('DashboardLoading', () => {
  it('draws the skeletons of the mockup, hidden from assistive technologies', async () => {
    const { container } = render(<DashboardLoading />);

    const [figures, columns] = Array.from(container.children);
    expect(container.children).toHaveLength(2);
    expect(figures).toHaveAttribute('aria-hidden', 'true');
    expect(columns).toHaveAttribute('aria-hidden', 'true');
    expect(figures?.children).toHaveLength(4);
    expect(figures?.firstElementChild?.children).toHaveLength(3);
    const [posts, aside] = Array.from(columns?.querySelectorAll('section') ?? []);
    expect(posts?.children).toHaveLength(6);
    expect(aside?.children).toHaveLength(3);
    expect(container).toHaveTextContent('');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives each bar of a post the width of the mockup', () => {
    const { container } = render(<DashboardLoading />);

    const firstPost = container.querySelector('section > div');
    expect(
      Array.from(
        firstPost?.querySelectorAll<HTMLElement>(':scope > div > span') ?? [],
        (bar) => bar.style.width,
      ),
    ).toEqual(['70%', '40%']);
  });
});
