import { describe, expect, it } from 'vitest';

import type { MemberListResponse, MemberResponse } from '../../../api/types';
import { replaceMember, setMemberReview } from './members';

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

/** Team of the Accounts mockup. */
const TEAM: MemberListResponse = { items: [CAMILLE, HUGO] };

describe('setMemberReview', () => {
  it('changes the review of the member alone, in a new team', () => {
    const team = setMemberReview({ team: TEAM, userId: 'hugo', requiresReview: false });

    expect(team?.items).toEqual([CAMILLE, { ...HUGO, requires_review: false }]);
    expect(team).not.toBe(TEAM);
    expect(TEAM.items[1]?.requires_review).toBe(true);
  });

  it('keeps the team for an unknown member', () => {
    expect(setMemberReview({ team: TEAM, userId: 'lea', requiresReview: false })?.items).toEqual(
      TEAM.items,
    );
  });

  it('keeps no team as none', () => {
    expect(setMemberReview({ team: undefined, userId: 'hugo', requiresReview: false })).toBe(
      undefined,
    );
  });
});

describe('replaceMember', () => {
  it('puts the member in its place', () => {
    const changed = { ...HUGO, role: 'viewer' as const, requires_review: false };

    expect(replaceMember({ team: TEAM, member: changed })?.items).toEqual([CAMILLE, changed]);
  });

  it('keeps the team for a member who left it', () => {
    expect(replaceMember({ team: TEAM, member: { ...HUGO, user_id: 'lea' } })?.items).toEqual(
      TEAM.items,
    );
  });

  it('keeps no team as none', () => {
    expect(replaceMember({ team: undefined, member: HUGO })).toBeUndefined();
  });
});
