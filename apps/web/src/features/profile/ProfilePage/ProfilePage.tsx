import { useSuspenseQuery } from '@tanstack/react-query';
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
 * card. A read that fails reaches the server error page.
 */
export function ProfilePage() {
  useDocumentTitle(PAGES.profile.documentTitle);
  const { data: profile } = useSuspenseQuery(profileQueryOptions());
  const { logOut, isLoggingOut } = useLogOut();
  const workspace = useStore(sessionStore, (state) => state.session?.workspace);

  return (
    <ProfileView
      profile={profile}
      onLogOut={logOut}
      isLoggingOut={isLoggingOut}
      role={workspace?.role}
      requiresReview={workspace?.requires_review}
    />
  );
}
