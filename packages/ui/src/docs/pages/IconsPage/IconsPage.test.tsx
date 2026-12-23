import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ICON_NAMES } from '../../../components/Icon/utils';
import { findAxeViolations } from '../../test/axe';
import { IconsPage } from './IconsPage';

/** Empty state of the search, from the decision of the designer of December 7, 2026. */
const NO_MATCH_TEXT = 'Aucune icône ne porte ce nom. Les noms sont en anglais, comme dans le code.';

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

  it('tells when no icon matches, a French name included', async () => {
    render(<IconsPage />);

    await userEvent.type(screen.getByRole('searchbox'), 'fusée');

    expect(screen.getByRole('status')).toHaveTextContent(NO_MATCH_TEXT);
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('renders without icons or README', () => {
    render(<IconsPage names={[]} readme="" />);

    expect(screen.getByRole('status')).toHaveTextContent(NO_MATCH_TEXT);
  });
});
