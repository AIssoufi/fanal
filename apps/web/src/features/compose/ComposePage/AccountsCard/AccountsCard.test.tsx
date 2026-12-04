import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { MOCK_ACCOUNTS, MOCK_SOCIAL_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import { AccountsCard } from './AccountsCard';

describe('AccountsCard', () => {
  it('renders without props: the title and no account chosen', () => {
    render(<AccountsCard />);

    expect(screen.getByRole('heading', { name: 'Publier sur' })).toBeInTheDocument();
    expect(screen.getByText('Aucun compte sélectionné')).toBeInTheDocument();
    expect(screen.queryAllByRole('button')).toEqual([]);
  });

  it('presses the chips of the accounts of the post and counts them', () => {
    render(
      <AccountsCard
        accounts={MOCK_ACCOUNTS}
        selectedIds={[MOCK_SOCIAL_ACCOUNTS.facebook, MOCK_SOCIAL_ACCOUNTS.x, 'parti']}
      />,
    );

    expect(screen.getByText('2 comptes sélectionnés')).toBeInTheDocument();
    const pressed = screen
      .getAllByRole('button', { pressed: true })
      .map((chip) => chip.textContent);
    expect(pressed).toHaveLength(2);
    expect(pressed[0]).toContain('Facebook');
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(3);
  });

  it('tells which account the user adds or removes', async () => {
    const onToggle = vi.fn();
    render(<AccountsCard accounts={MOCK_ACCOUNTS} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole('button', { name: /YouTube/u }));

    expect(onToggle).toHaveBeenCalledWith(MOCK_SOCIAL_ACCOUNTS.youtube);
  });

  it('locks the choice when it may not change', async () => {
    const onToggle = vi.fn();
    render(<AccountsCard accounts={MOCK_ACCOUNTS} onToggle={onToggle} disabled />);

    await userEvent.click(screen.getByRole('button', { name: /LinkedIn/u }));

    expect(onToggle).not.toHaveBeenCalled();
  });

  it('tells what the choice lacks under the chips', () => {
    render(
      <AccountsCard accounts={MOCK_ACCOUNTS} id="comptes" error="Choisissez au moins un compte." />,
    );

    const group = screen.getByRole('group', { name: 'Publier sur' });
    expect(group).toHaveAttribute('id', 'comptes');
    expect(group).toHaveAccessibleDescription('Choisissez au moins un compte.');
  });

  it('has no accessibility violation', async () => {
    const { container } = render(
      <AccountsCard
        accounts={MOCK_ACCOUNTS}
        selectedIds={[MOCK_SOCIAL_ACCOUNTS.x]}
        error="Choisissez au moins un compte."
      />,
    );

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
