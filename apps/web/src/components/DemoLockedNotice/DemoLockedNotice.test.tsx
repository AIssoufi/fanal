import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { DemoLockedNotice } from './DemoLockedNotice';
import { notice } from './DemoLockedNotice.css';

describe('DemoLockedNotice', () => {
  it('tells what the demo keeps, its padlock being decorative', async () => {
    const { container } = render(<DemoLockedNotice>Rien à changer.</DemoLockedNotice>);

    expect(screen.getByText('Rien à changer.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.firstChild).toHaveClass(notice.classNames.variants.outlined.false);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('is outlined on the background of the page', () => {
    const { container } = render(<DemoLockedNotice outlined>Rien à changer.</DemoLockedNotice>);

    expect(container.firstChild).toHaveClass(notice.classNames.variants.outlined.true);
  });
});
