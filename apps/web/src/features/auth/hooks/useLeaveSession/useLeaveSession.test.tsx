import { screen, waitFor } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { PROFILE_QUERY_KEY } from '../../../../api/constants';
import { sessionStore } from '../../../../api/session/store';
import { createTestQueryClient } from '../../../../test/query';
import { renderWithRouter } from '../../../../test/router';
import { openTestSession } from '../../../../test/session';
import { composeDraftStore } from '../../../compose/store/composeDraftStore';
import { type LeaveSessionParams, useLeaveSession } from './useLeaveSession';

/** Button that leaves the session with the hook. */
function LeaveButton({ to }: LeaveSessionParams) {
  const leaveSession = useLeaveSession();
  return (
    <button type="button" onClick={() => void leaveSession({ to })}>
      Partir
    </button>
  );
}

/**
 * Renders the button on the profile page, with a tab that holds a session, a read and a draft.
 *
 * @param params Page that the button opens.
 * @returns The render result with the router, and the client of the data layer.
 */
async function renderSignedIn({ to }: LeaveSessionParams) {
  openTestSession();
  const queryClient = createTestQueryClient();
  queryClient.setQueryData(PROFILE_QUERY_KEY, { name: 'Camille Roux' });
  composeDraftStore.getState().startDraft({ ownerId: 'camille' });
  const view = await renderWithRouter({
    ui: <LeaveButton to={to} />,
    path: '/profil',
    queryClient,
  });
  return { ...view, queryClient };
}

describe('useLeaveSession', () => {
  it.each(['/connexion', '/inscription'] as const)(
    'opens %s in place of the page and forgets the session, the reads and the draft',
    async (to) => {
      const { router, queryClient } = await renderSignedIn({ to });
      const historyLength = router.history.length;

      await userEvent.click(screen.getByRole('button', { name: 'Partir' }));

      await waitFor(() => {
        expect(router.state.location.pathname).toBe(to);
      });
      await waitFor(() => {
        expect(sessionStore.getState().session).toBeNull();
      });
      expect(sessionStore.getState().expiredSession).toBeNull();
      expect(queryClient.getQueryData(PROFILE_QUERY_KEY)).toBeUndefined();
      expect(composeDraftStore.getState().draft).toBeNull();
      expect(router.history.length).toBe(historyLength);
    },
  );
});
