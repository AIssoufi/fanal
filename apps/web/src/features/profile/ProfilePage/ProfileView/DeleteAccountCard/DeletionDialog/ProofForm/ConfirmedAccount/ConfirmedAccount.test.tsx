import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../../../../test/axe';
import { ConfirmedAccount } from './ConfirmedAccount';

describe('ConfirmedAccount', () => {
  it('names the account that Google confirmed, and takes the focus from a script', async () => {
    const confirmedRef = createRef<HTMLParagraphElement>();
    const { container } = render(
      <ConfirmedAccount
        name="Jade Morel"
        email="jade.morel@example.com"
        confirmedRef={confirmedRef}
      />,
    );
    confirmedRef.current?.focus();

    expect(screen.getByText('Jade Morel')).toBeInTheDocument();
    expect(screen.getByText('jade.morel@example.com')).toBeInTheDocument();
    expect(screen.getByText('Identité confirmée')).toHaveFocus();
    expect(screen.queryByRole('button')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
