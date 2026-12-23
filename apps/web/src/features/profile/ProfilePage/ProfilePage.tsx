import { useSuspenseQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useStore } from 'zustand';

import { profileQueryOptions } from '../../../api/profile';
import { sessionStore } from '../../../api/session/store';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { useLogOut } from '../../auth/hooks/useLogOut/useLogOut';
import { ProfileView } from './ProfileView/ProfileView';

/**
 * "Mon profil" page of the signed-in user, at `/profil`: the profile that the route loaded, the
 * role of the session, which the profile of the demo shows, and the sign-out of its "Session"
 * card. A read that fails reaches the server error page. Google sends the user who deletes their
 * account back here, with the outcome of the proof in `suppression`: once the dialog has read it,
 * it leaves the address, so that a reload or a step back does not open the dialog again.
 */
export function ProfilePage() {
  useDocumentTitle(PAGES.profile.documentTitle);
  const { data: profile } = useSuspenseQuery(profileQueryOptions());
  const { logOut, isLoggingOut } = useLogOut();
  const workspace = useStore(sessionStore, (state) => state.session?.workspace);
  const { suppression } = useSearch({ from: '/app/profil' });
  const navigate = useNavigate();

  return (
    <ProfileView
      profile={profile}
      onLogOut={logOut}
      isLoggingOut={isLoggingOut}
      role={workspace?.role}
      requiresReview={workspace?.requires_review}
      deletionOutcome={suppression}
      onDeletionOutcomeRead={() => void navigate({ to: '/profil', search: {}, replace: true })}
    />
  );
}
