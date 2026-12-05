import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { InvitationSkeleton } from './InvitationSkeleton';

describe('InvitationSkeleton', () => {
  it('tells screen readers that the invitation loads, and hides its bars', async () => {
    const { container } = render(<InvitationSkeleton />);

    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(/^Lecture de l’invitation…$/u);
    expect(status).toHaveAttribute('aria-live', 'polite');
    const bars = [...status.children].slice(1);
    expect(bars).toHaveLength(6);
    expect(bars.every((bar) => bar.getAttribute('aria-hidden') === 'true')).toBe(true);
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
