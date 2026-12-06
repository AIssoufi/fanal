import type { IconName } from '@fanal/ui';

import type { Role } from '../../api/types';

/** What the navigation shows of the signed-in user and of their workspace. */
export interface SessionSummary {
  /** Full name of the signed-in user, such as "Camille Roux". */
  userName?: string;
  /** Name of the workspace, such as "Maison Lumen". */
  workspaceName?: string;
  /** Role of the user in the workspace, which the profile card of the menu names. */
  role?: Role;
  /** Number of social accounts connected to the workspace, shown next to "Comptes". */
  connectedAccountCount?: number;
  /** Number of drafts of the workspace, shown next to "Brouillons". */
  draftCount?: number;
  /** Whether the user approves posts, an admin, who has the entry of the posts to review. */
  canReviewPosts?: boolean;
  /**
   * Number of posts that wait for a review, shown next to « À valider » in the sidebar and
   * « Publications à valider » in the menu of a phone.
   */
  pendingReviewCount?: number;
}

/** Path of a page that the navigation links to. */
export type NavigationPath =
  | '/'
  | '/publier'
  | '/calendrier'
  | '/brouillons'
  | '/validation'
  | '/comptes'
  | '/statistiques'
  | '/menu';

/** One entry of a navigation. */
export interface NavigationItem {
  /** Text of the entry, such as "Calendrier". */
  label: string;
  /** Page the entry leads to. */
  to: NavigationPath;
  /** Icon above the label, in the tablet rail and the mobile tab bar. */
  icon?: IconName;
  /** Whether the entry is current only on its exact path, as the dashboard on `/`. */
  exact?: boolean;
  /** Whether only a user who approves posts, an admin, has the entry. */
  isForReviewers?: boolean;
}
