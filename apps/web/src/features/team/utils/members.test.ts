import { describe, expect, it } from 'vitest';

import type { MemberListResponse, MemberResponse } from '../../../api/types';
import { replaceMember, setMemberReview, setMemberRole } from './members';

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

describe('setMemberRole', () => {
  it('changes the role of the member only, keeping their review until the API answers', () => {
    const team = setMemberRole({ team: TEAM, userId: HUGO.user_id, role: 'viewer' });

    expect(team?.items).toEqual([CAMILLE, { ...HUGO, role: 'viewer' }]);
    expect(TEAM.items[1]?.role).toBe('editor');
  });

  it('keeps the team for a member it does not hold', () => {
    expect(setMemberRole({ team: TEAM, userId: 'someone-else', role: 'admin' })?.items).toEqual(
      TEAM.items,
    );
  });

  it('keeps a team that the cache does not hold yet', () => {
    expect(setMemberRole({ team: undefined, userId: HUGO.user_id, role: 'admin' })).toBeUndefined();
  });
});
