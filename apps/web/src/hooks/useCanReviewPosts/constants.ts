import type { Role } from '../../api/types';

/** Roles that approve the posts of the editors who need a review, as `can_review_posts` of the API. */
export const REVIEWER_ROLES: ReadonlySet<Role> = new Set(['admin']);
