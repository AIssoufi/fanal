import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { PostSort } from '../../../../api/types';
import { findAxeViolations } from '../../../../test/axe';
import { DraftsToolbar } from './DraftsToolbar';

/**
 * Toolbar that keeps its own search and order, as the page does, and reports each change.
 *
 * @returns The toolbar.
 */
function ControlledToolbar({
  onSearchChange,
  onSortChange,
}: {
  onSearchChange: (search: string) => void;
  onSortChange: (sort: PostSort) => void;
}) {
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<PostSort>('updated');
  return (
    <DraftsToolbar
      search={search}
      onSearchChange={(value) => {
        setSearch(value);
        onSearchChange(value);
      }}
      sort={sort}
      onSortChange={(value) => {
        setSort(value);
        onSortChange(value);
      }}
    />
  );
}

describe('DraftsToolbar', () => {
  it('renders an empty search and the most recent changes first without any prop', async () => {
    const { container } = render(<DraftsToolbar />);

    const search = screen.getByRole('searchbox', { name: 'Rechercher un brouillon' });
    expect(search).toHaveValue('');
    expect(search).toHaveAttribute('placeholder', 'Titre ou texte');
    expect(screen.getByRole('button', { name: 'Modifiés récemment' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Par date prévue' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('reports what the user types and the order they pick', async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onSortChange = vi.fn();
    render(<ControlledToolbar onSearchChange={onSearchChange} onSortChange={onSortChange} />);

    await user.type(screen.getByRole('searchbox'), 'verre');
    await user.click(screen.getByRole('button', { name: 'Par date prévue' }));

    expect(onSearchChange).toHaveBeenLastCalledWith('verre');
    expect(screen.getByRole('searchbox')).toHaveValue('verre');
    expect(onSortChange).toHaveBeenCalledExactlyOnceWith('scheduled');
    expect(screen.getByRole('button', { name: 'Par date prévue' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('shows the order it is given', () => {
    render(<DraftsToolbar search="opaline" sort="scheduled" />);

    expect(screen.getByRole('searchbox')).toHaveValue('opaline');
    expect(screen.getByRole('button', { name: 'Par date prévue' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('keeps working without callbacks', async () => {
    const user = userEvent.setup();
    render(<DraftsToolbar />);

    await user.type(screen.getByRole('searchbox'), 'a');
    await user.click(screen.getByRole('button', { name: 'Par date prévue' }));

    expect(screen.getByRole('searchbox')).toHaveValue('');
  });
});
