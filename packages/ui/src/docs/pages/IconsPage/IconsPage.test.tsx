import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ICON_NAMES } from '../../../components/Icon/utils';
import { findAxeViolations } from '../../test/axe';
import { IconsPage } from './IconsPage';

describe('IconsPage', () => {
  it('shows the stroke, the iconography of the README and every icon of the kit', async () => {
    const { container } = render(<IconsPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Icônes' })).toBeInTheDocument();
    expect(screen.getByText('Trait de 1,8, en 16, 20 et 24 px.')).toBeInTheDocument();
    expect(
      screen.getByText(/Icônes au trait, dessinées sur une grille de 24 px/),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(ICON_NAMES.length);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('filters the icons by name', async () => {
    render(<IconsPage />);

    await userEvent.type(
      screen.getByRole('searchbox', { name: 'Rechercher une icône' }),
      'chevron',
    );

    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'chevronDown',
      'chevronLeft',
      'chevronRight',
    ]);
  });

  it('tells when no icon matches', async () => {
    render(<IconsPage />);

    await userEvent.type(screen.getByRole('searchbox'), 'fusée');

    expect(screen.getByRole('status')).toHaveTextContent('Aucune icône ne porte ce nom.');
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('renders without icons or README', () => {
    render(<IconsPage names={[]} readme="" />);

    expect(screen.getByRole('status')).toHaveTextContent('Aucune icône ne porte ce nom.');
  });
});
