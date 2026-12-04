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

describe('MemberRow', () => {
  it('shows an admin, signed in, who publishes without review', async () => {
    const { container } = renderRow({ member: CAMILLE, isSelf: true, canManage: true });

    expect(screen.getByRole('listitem')).toHaveTextContent(
      'CRCamille Rouxcamille@maisonlumen.frAdministrateurPublie sans validation',
    );
    expect(screen.getByText('CR')).toHaveClass(avatarRecipe.classNames.variants.tone.signal);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('lets an admin tick the review of an editor, described by the name', async () => {
    const onReviewChange = vi.fn();
    const { container } = renderRow({ member: HUGO, canManage: true, onReviewChange });

    const box = screen.getByRole('checkbox', { name: REVIEW });
    expect(box).toBeChecked();
    expect(box).toHaveAccessibleDescription('Hugo Martin');
    expect(screen.getByText('HM')).toHaveClass(avatarRecipe.classNames.variants.tone.tint);
    await userEvent.click(box);

    expect(onReviewChange).toHaveBeenCalledWith(false);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([
    [true, REVIEW],
    [false, 'Publie sans validation'],
  ])('tells a member whether an editor reviewed %s is', (requiresReview, text) => {
    renderRow({ member: { ...HUGO, requires_review: requiresReview } });

    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
  });

  it('leaves the review of a viewer empty', () => {
    renderRow({ member: { ...HUGO, role: 'viewer', requires_review: false }, canManage: true });

    expect(screen.getByText('Lecteur')).toBeInTheDocument();
    expect(screen.queryByText(REVIEW)).not.toBeInTheDocument();
    expect(screen.queryByText('Publie sans validation')).not.toBeInTheDocument();
  });

  it('leaves out the pill of an unknown role', () => {
    renderRow({ member: { ...HUGO, role: 'owner' as 'admin' } });

    expect(screen.getByRole('listitem')).toHaveTextContent('HMHugo Martinhugo@maisonlumen.fr');
  });

  it('renders nothing without a member', () => {
    renderRow({});

    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});
