import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MemberResponse } from '../../../../api/types';
import { avatarRecipe } from '../../../../components/Avatar/Avatar.css';
import { findAxeViolations } from '../../../../test/axe';
import { MemberRow } from './MemberRow';

/** Hugo Martin, editor whose posts go through a review. */
const HUGO: MemberResponse = {
  user_id: 'hugo',
  name: 'Hugo Martin',
  email: 'hugo@maisonlumen.fr',
  role: 'editor',
  requires_review: true,
  joined_at: '2026-09-10T08:00:00Z',
};

/** Camille Roux, admin. */
const CAMILLE: MemberResponse = {
  ...HUGO,
  user_id: 'camille',
  name: 'Camille Roux',
  email: 'camille@maisonlumen.fr',
  role: 'admin',
  requires_review: false,
};

/** Name of the review box. */
const REVIEW = 'Validation requise avant publication';

/**
 * Renders a row in its list.
 *
 * @param props Props of the row.
 * @returns The render result.
 */
function renderRow(props: Parameters<typeof MemberRow>[0]) {
  return render(
    <ul>
      <MemberRow {...props} />
    </ul>,
  );
}

/** Paul Garnier, viewer. */
const PAUL: MemberResponse = {
  ...HUGO,
  user_id: 'paul',
  name: 'Paul Garnier',
  email: 'paul@maisonlumen.fr',
  role: 'viewer',
  requires_review: false,
};

/** Hint of the only admin, on their own row. */
const SOLE_ADMIN_HINT =
  'Seul administrateur de l’espace. Nommez-en un autre avant de changer votre rôle.';

/** Reason of a 409 `last-admin`, under the row. */
const LAST_ADMIN_MESSAGE =
  'L’espace doit garder au moins un administrateur. Nommez-en un autre avant de changer ce rôle.';

describe('MemberRow', () => {
  it('shows the only admin, signed in, with their pill and why it stays', async () => {
    const { container } = renderRow({
      member: CAMILLE,
      isSelf: true,
      canManage: true,
      isSoleAdmin: true,
    });

    expect(screen.getByRole('listitem')).toHaveTextContent(
      `CRCamille Roux (vous)camille@maisonlumen.frAdministrateur${SOLE_ADMIN_HINT}Publie sans validation`,
    );
    expect(screen.getByText('CR')).toHaveClass(avatarRecipe.classNames.variants.tone.signal);
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives a menu to an admin who is not the only one, named after them', async () => {
    const onRoleChange = vi.fn();
    renderRow({ member: CAMILLE, isSelf: true, canManage: true, onRoleChange });

    const menu = screen.getByRole('combobox', { name: 'Rôle de Camille Roux (vous)' });
    expect(menu).toHaveValue('admin');
    expect(screen.queryByText(SOLE_ADMIN_HINT)).toBeNull();
    await userEvent.selectOptions(menu, 'Lecteur');

    expect(onRoleChange).toHaveBeenCalledExactlyOnceWith('viewer');
  });

  it('lets an admin change the role of a member and tick the review of an editor', async () => {
    const onRoleChange = vi.fn();
    const onReviewChange = vi.fn();
    const { container } = renderRow({
      member: HUGO,
      canManage: true,
      isSoleAdmin: true,
      onRoleChange,
      onReviewChange,
    });

    const menu = screen.getByRole('combobox', { name: 'Rôle de Hugo Martin' });
    expect(menu).toHaveValue('editor');
    const box = screen.getByRole('checkbox', { name: REVIEW });
    expect(box).toBeChecked();
    expect(box).toHaveAccessibleDescription('Hugo Martin');
    expect(screen.getByText('HM')).toHaveClass(avatarRecipe.classNames.variants.tone.tint);
    await userEvent.click(box);
    await userEvent.selectOptions(menu, 'Administrateur');

    expect(onReviewChange).toHaveBeenCalledWith(false);
    expect(onRoleChange).toHaveBeenCalledExactlyOnceWith('admin');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('tells that a viewer reads the posts, without a box', () => {
    renderRow({ member: PAUL, canManage: true });

    expect(screen.getByRole('combobox', { name: 'Rôle de Paul Garnier' })).toHaveValue('viewer');
    expect(screen.getByText('Lit les publications, sans en créer')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('makes the menu wait while the change is on its way', () => {
    renderRow({ member: PAUL, canManage: true, isSavingRole: true });

    expect(screen.getByRole('combobox', { name: 'Rôle de Paul Garnier' })).toHaveAttribute(
      'aria-busy',
      'true',
    );
  });

  it('tells under the row why the API kept the last admin', async () => {
    const { container } = renderRow({ member: HUGO, canManage: true, isLastAdmin: true });

    expect(screen.getByRole('alert')).toHaveTextContent(LAST_ADMIN_MESSAGE);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([
    [HUGO, REVIEW],
    [{ ...HUGO, requires_review: false }, 'Publie sans validation'],
    [CAMILLE, 'Publie sans validation'],
    [PAUL, 'Lit les publications, sans en créer'],
  ])('shows pills and lines to a member who does not manage the team: %j', (member, text) => {
    renderRow({ member });

    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('leaves out the pill and the menu of an unknown role', () => {
    renderRow({ member: { ...HUGO, role: 'owner' as 'admin' }, canManage: true });

    expect(screen.getByRole('listitem')).toHaveTextContent('HMHugo Martinhugo@maisonlumen.fr');
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('renders nothing without a member', () => {
    renderRow({});

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});
