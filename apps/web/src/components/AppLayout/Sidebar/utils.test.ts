import { describe, expect, it } from 'vitest';

import type { SessionSummary } from '../types';
import { getSidebarItems } from './utils';

/**
 * Gives the labels of the entries that a user has.
 *
 * @param session What the navigation knows of the user.
 * @returns The labels, in their order.
 */
function labelsFor(session?: SessionSummary): string[] {
  return getSidebarItems(session).map(({ label }) => label);
}

describe('getSidebarItems', () => {
  it('gives an admin the posts to review after the drafts', () => {
    expect(labelsFor({ canReviewPosts: true })).toEqual([
      'Tableau de bord',
      'Publications',
      'Calendrier',
      'Brouillons',
      'Publications à valider',
      'Comptes',
      'Statistiques',
    ]);
  });

  it.each([
    [undefined],
    [{}],
    [{ canReviewPosts: false }],
    [{ canReviewPosts: 'oui' } as unknown as SessionSummary],
  ])('leaves them out for any other user: %j', (session) => {
    expect(labelsFor(session)).not.toContain('Publications à valider');
    expect(labelsFor(session)).toHaveLength(6);
  });
});
