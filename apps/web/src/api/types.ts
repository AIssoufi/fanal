import type { components } from './schema';

/** Body of the health check of the API. */
export type HealthResponse = components['schemas']['HealthResponse'];

/** Session that opened or was renewed, with its access token, user and workspace. */
export type SessionResponse = components['schemas']['SessionResponse'];

/** Body of the sign-in, `POST /auth/login`. */
export type LoginRequest = components['schemas']['LoginRequest'];

/** Body of the start of a sign-in with Google, `POST /auth/google`. */
export type GoogleSignInRequest = components['schemas']['GoogleSignInRequest'];

/** Page of Google where a sign-in with Google goes on, as `POST /auth/google` answers it. */
export type GoogleAuthorizationResponse = components['schemas']['GoogleAuthorizationResponse'];

/** Body of the sign-up, `POST /auth/signup`. */
export type SignUpRequest = components['schemas']['SignUpRequest'];

/**
 * Address that Google verified without an account, and the name it gave, as
 * `GET /auth/google/signup` answers them for the step of the sign-up.
 */
export type GoogleSignUpResponse = components['schemas']['GoogleSignUpResponse'];

/** Body of the step of the sign-up with Google, `POST /auth/google/signup`. */
export type GoogleSignUpRequest = components['schemas']['GoogleSignUpRequest'];

/** Body of a request for a password reset link, `POST /auth/password-reset`. */
export type PasswordResetRequest = components['schemas']['PasswordResetRequest'];

/** Body that names a password reset link by its token, `POST /auth/password-reset/check`. */
export type PasswordResetLink = components['schemas']['PasswordResetLink'];

/** Account of a valid password reset link, as `POST /auth/password-reset/check` answers it. */
export type PasswordResetAccount = components['schemas']['PasswordResetAccount'];

/** Body that chooses the new password of a link, `POST /auth/password-reset/confirm`. */
export type PasswordResetConfirmRequest = components['schemas']['PasswordResetConfirmRequest'];

/** Profile of the signed-in user, as `GET /me` and `PATCH /me` answer it. */
export type ProfileResponse = components['schemas']['ProfileResponse'];

/** Body that changes the name, the address or the time zone of the user, `PATCH /me`. */
export type ProfileUpdateRequest = components['schemas']['ProfileUpdateRequest'];

/** Body that changes the password of the signed-in user, `POST /me/password`. */
export type PasswordChangeRequest = components['schemas']['PasswordChangeRequest'];

/** What the deletion of the account of the user removes and leaves, `GET /me/deletion`. */
export type DeletionPreviewResponse = components['schemas']['DeletionPreviewResponse'];

/** Body that deletes the account of the user, `POST /me/deletion`. */
export type DeletionRequest = components['schemas']['DeletionRequest'];

/** Social network of an account, in the order of the design system. */
export type Network = components['schemas']['Network'];

/** Status of a post, from `draft` to `published` or `failed`. */
export type PostStatus = components['schemas']['PostStatus'];

/** Repetition of a post once published: `daily`, again each day at the same time. */
export type RepeatRule = components['schemas']['RepeatRule'];

/** Order of a list of posts: `updated`, the last changed first, or `scheduled`, by date. */
export type PostSort = components['schemas']['PostSort'];

/** Post of the workspace, with its thread and its accounts, as `/posts` answers it. */
export type PostResponse = components['schemas']['PostResponse'];

/** What happened to a post: its draft, a submission, or the decision of a review. */
export type PostEventKind = components['schemas']['PostEventKind'];

/** Event of the history of a post, with its member, its time and its comment. */
export type PostEventResponse = components['schemas']['PostEventResponse'];

/** History of a post, the latest event first, as `GET /posts/{post_id}/history` answers it. */
export type PostHistoryResponse = components['schemas']['PostHistoryResponse'];

/** Body of `POST /posts/{post_id}/approve`: the optional comment of the admin. */
export type ApprovalRequest = components['schemas']['ApprovalRequest'];

/** Body of `POST /posts/{post_id}/request-changes`: what the admin asks to change. */
export type ChangesRequest = components['schemas']['ChangesRequest'];

/** Social account that a post goes out on. */
export type PostTargetResponse = components['schemas']['PostTargetResponse'];

/** Why the signed-in user may not move a post to another date. */
export type MoveRefusal = components['schemas']['MoveRefusal'];

/** Whether the signed-in user may move a post to another date and, if not, why. */
export type PostMoveResponse = components['schemas']['PostMoveResponse'];

/** Body that moves a post, `POST /posts/{post_id}/move`: its new date and the one seen. */
export type PostMoveRequest = components['schemas']['PostMoveRequest'];

/** Posts that the filters of `GET /posts` keep, in the order asked. */
export type PostListResponse = components['schemas']['PostListResponse'];

/** Body of a new draft, `POST /posts`: a field left out is empty. */
export type PostCreateRequest = components['schemas']['PostCreateRequest'];

/** Body that changes a draft, `PATCH /posts/{post_id}`: a field left out keeps its value. */
export type PostUpdateRequest = components['schemas']['PostUpdateRequest'];

/** Social account connected to the workspace, without its token, as `GET /accounts` answers. */
export type AccountResponse = components['schemas']['AccountResponse'];

/** Settings of a social account in Fanal: its usual slots, its signature and its review. */
export type AccountSettings = components['schemas']['AccountSettingsResponse'];

/**
 * Body that changes the name in Fanal and the settings of an account, `PATCH
 * /accounts/{account_id}`: a field left out keeps its value.
 */
export type AccountUpdateRequest = components['schemas']['AccountUpdateRequest'];

/** Social accounts of the workspace, in the order of the networks, then by name. */
export type AccountListResponse = components['schemas']['AccountListResponse'];

/**
 * Address of the authorization page of a network, where the admin lets Fanal publish, as
 * `POST /accounts/connect/{network}` answers it.
 */
export type AuthorizationResponse = components['schemas']['AuthorizationResponse'];

/** Hashtag of the team and how many posts use it, as `GET /hashtags` answers. */
export type HashtagResponse = components['schemas']['HashtagResponse'];

/** Hashtags of the team, the most used first, then in alphabetical order. */
export type HashtagListResponse = components['schemas']['HashtagListResponse'];

/** Account of a network that a post may mention, as `GET /mentions` answers. */
export type MentionResponse = components['schemas']['MentionResponse'];

/** Accounts to mention that answer a search, in the order of the directory. */
export type MentionListResponse = components['schemas']['MentionListResponse'];

/** Period of the Stats screen, `7d`, `30d` or `90d`, which ends on the last day collected. */
export type StatsPeriod = components['schemas']['StatsPeriod'];

/** Step of the chart of the interactions: `day` over 7 days, `week` otherwise. */
export type StatsGranularity = components['schemas']['Granularity'];

/** One bar of the chart of the interactions: a day, or a week cut to the period. */
export type ChartBarResponse = components['schemas']['ChartBarResponse'];

/** A post published on one account, among the three with the most interactions. */
export type TopPostResponse = components['schemas']['TopPostResponse'];

/** What the posts of one network did over the period. */
export type NetworkStatsResponse = components['schemas']['NetworkStatsResponse'];

/** Statistics of the workspace over a period, as `GET /stats` answers. */
export type StatsResponse = components['schemas']['StatsResponse'];

/** Kind of a media: `image` or `video`. */
export type MediaKind = components['schemas']['MediaKind'];

/** Image or video of the library of the workspace, with the address of its file. */
export type MediaResponse = components['schemas']['MediaResponse'];

/** Library of the workspace, the last uploaded first, as `GET /media` answers. */
export type MediaListResponse = components['schemas']['MediaListResponse'];

/** File to upload, `POST /media/upload-url`: its name, its type and its size in bytes. */
export type UploadUrlRequest = components['schemas']['UploadUrlRequest'];

/** Where the browser sends a file: the address, the method and the headers to send. */
export type UploadTargetResponse = components['schemas']['UploadTargetResponse'];

/** Media added to the library, with where its file goes, as `POST /media/upload-url` answers. */
export type UploadUrlResponse = components['schemas']['UploadUrlResponse'];

/** Role of a member in their workspace: admin, editor or viewer. */
export type Role = components['schemas']['Role'];

/** Member of the workspace, with their role and whether their posts go through a review. */
export type MemberResponse = components['schemas']['MemberResponse'];

/** Members of the workspace, in the order they joined it, as `GET /members` answers. */
export type MemberListResponse = components['schemas']['MemberListResponse'];

/** What an admin changes of a member, `PATCH /members/{user_id}`; a field left out stays. */
export type MemberUpdateRequest = components['schemas']['MemberUpdateRequest'];

/** Request of the editor role sent, `POST /access-requests`: the admin who receives it. */
export type AccessRequestResponse = components['schemas']['AccessRequestResponse'];

/** Invitation to send, `POST /invitations`: the address, the role and the review. */
export type InvitationRequest = components['schemas']['InvitationRequest'];

/** Invitation sent, with the end of the validity of its link. */
export type InvitationResponse = components['schemas']['InvitationResponse'];

/**
 * What the page of the link of an invitation shows before it is accepted
 * (`GET /invitations/{token}`): the address, the workspace, who invites, the role, and whether the
 * address has an account already.
 */
export type InvitationPreviewResponse = components['schemas']['InvitationPreviewResponse'];

/**
 * Acceptance of an invitation (`POST /invitations/{token}/accept`): the name and the password of a
 * new account, or the password alone of the account of the address.
 */
export type InvitationAcceptRequest = components['schemas']['InvitationAcceptRequest'];

/** One value of a request that the API refused, from the `errors` of a 422 problem. */
export interface ProblemIssue {
  /** Field of the body, such as `password`. */
  field: string;
  /** Rule broken, such as `string_too_short` or `password_rules`. */
  code: string;
  /** Network whose limit a text passes, such as `x`, for `too_long` only; read with care. */
  network?: unknown;
  /** Characters beyond the limit of that network, for `too_long` only; read with care. */
  excess?: unknown;
}

/**
 * Body of an API error in the problem details format (RFC 9457). Every member is optional: the
 * API may send some of them, or another body.
 */
export interface ProblemDetails {
  /** Address that identifies the kind of problem. */
  type?: string;
  /** Short summary of the kind of problem, such as "Post not found". */
  title?: string;
  /** HTTP status of the response. */
  status?: number;
  /** Explanation of this occurrence of the problem. */
  detail?: string;
  /** Address of this occurrence of the problem. */
  instance?: string;
  /** Each value that a 422 refused, when the API lists them. */
  errors?: ProblemIssue[];
}

/**
 * What a call of the API client resolves to: the body of a success, or the body of an error
 * along with the response.
 */
export type ApiResult<Data> =
  | { data: Data; error?: never; response: Response }
  | { data?: never; error?: unknown; response: Response };
