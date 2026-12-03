import type { IconName } from '@fanal/ui';

/** What the navigation shows of the signed-in user and of their workspace. */
export interface SessionSummary {
  /** Full name of the signed-in user, such as "Camille Roux". */
  userName?: string;
  /** Name of the workspace, such as "Maison Lumen". */
  workspaceName?: string;
  /** Number of social accounts connected to the workspace, shown next to "Comptes". */
  connectedAccountCount?: number;
  /** Number of drafts of the workspace, shown next to "Brouillons". */
  draftCount?: number;
}

/** Path of a page that the navigation links to. */
export type NavigationPath =
  '/' | '/publier' | '/calendrier' | '/brouillons' | '/comptes' | '/statistiques' | '/menu';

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
}
