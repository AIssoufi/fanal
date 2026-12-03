import type { SessionSummary } from '../components/AppLayout/types';

/**
 * Session of the demo, with the user, workspace and counts of the Sidebar mockup. The navigation
 * shows it until the session comes from the API (backlog tickets T04c and T07).
 */
export const DEMO_SESSION: SessionSummary = {
  userName: 'Camille Roux',
  workspaceName: 'Maison Lumen',
  connectedAccountCount: 5,
  draftCount: 4,
};
