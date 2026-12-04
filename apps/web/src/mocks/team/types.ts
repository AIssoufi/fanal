import type { MemberResponse, Role } from '../../api/types';

/** Member of a workspace in the mocks: the member as the API answers it, with its workspace. */
export interface MockMember extends MemberResponse {
  /** Id of the workspace of the membership. */
  workspaceId: string;
}

/** Invitation sent through the mocks, pending until it expires. */
export interface MockInvitation {
  /** Id of the workspace that the address is invited to. */
  workspaceId: string;
  /** Address invited, in lowercase, without surrounding blanks. */
  email: string;
  /** Role that the person gets once they accept. */
  role: Role;
  /** Whether the posts of the person go through a review, for an editor only. */
  requiresReview: boolean;
  /** End of the validity of the link, in ISO 8601, UTC. */
  expiresAt: string;
  /** Token of the link of the e-mail, which opens `/invitation?jeton=`. */
  token: string;
  /** Name of the workspace, which the page of the link shows. */
  workspaceName: string;
  /** Name of the admin who invites, or `null` once their account is gone. */
  invitedBy: string | null;
  /** Whether the person accepted: the link then serves no more. */
  isAccepted: boolean;
}

/** State of the mocks of the team routes. */
export interface MockTeamState {
  /** Memberships of every workspace of the mocks, in the order they were made. */
  members: MockMember[];
  /** Invitations sent, a new one of an address replacing the pending one. */
  invitations: MockInvitation[];
}

/** Changes of a member that a valid body of `PATCH /members/{user_id}` asks for. */
export interface MockMemberChanges {
  /** New role, or `undefined` to keep it. */
  role?: Role;
  /** New review, or `undefined` to keep it. */
  requiresReview?: boolean;
}

/** Invitation that a valid body of `POST /invitations` asks for. */
export interface MockInvitationRequest {
  /** Address, in lowercase, without surrounding blanks. */
  email: string;
  /** Role of the invitation. */
  role: Role;
  /** Review asked, before the rule of the roles applies. */
  requiresReview: boolean;
}
