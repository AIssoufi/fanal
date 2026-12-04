import { MOCK_TEAM_SEEDS } from './constants';
import { createDemoInvitations } from './invitations';
import type { MockTeamState } from './types';

/**
 * State of the mocks of the team routes, shared by their handlers. It lives as long as the page:
 * a reload forgets the changes of the members and the invitations sent or accepted, and brings the
 * invitations of the demo back.
 */
export const mockTeamState: MockTeamState = {
  members: MOCK_TEAM_SEEDS.map((member) => ({ ...member })),
  invitations: createDemoInvitations(Date.now()),
};

/**
 * Puts the team of the mocks back as it starts, between two tests: the mockup's, with the
 * invitations of the demo alone.
 */
export function resetMockTeam(): void {
  mockTeamState.members = MOCK_TEAM_SEEDS.map((member) => ({ ...member }));
  mockTeamState.invitations = createDemoInvitations(Date.now());
}
