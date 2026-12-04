import { MOCK_TEAM_SEEDS } from './constants';
import type { MockTeamState } from './types';

/**
 * State of the mocks of the team routes, shared by their handlers. It lives as long as the page:
 * a reload forgets the changes of the members and the invitations sent.
 */
export const mockTeamState: MockTeamState = {
  members: MOCK_TEAM_SEEDS.map((member) => ({ ...member })),
  invitations: [],
};

/** Puts the team of the mocks back as it starts, between two tests: the mockup's, no invitation. */
export function resetMockTeam(): void {
  mockTeamState.members = MOCK_TEAM_SEEDS.map((member) => ({ ...member }));
  mockTeamState.invitations = [];
}
