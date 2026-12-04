import { useSuspenseQuery } from '@tanstack/react-query';

import { profileQueryOptions } from '../../../api/profile';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { useLogOut } from '../../auth/hooks/useLogOut/useLogOut';
import { ProfileView } from './ProfileView/ProfileView';

/**
 * "Mon profil" page of the signed-in user, at `/profil`: the profile that the route loaded, and
 * the sign-out of its "Session" card. A read that fails reaches the server error page.
 */
export function ProfilePage() {
  useDocumentTitle(PAGES.profile.documentTitle);
  const { data: profile } = useSuspenseQuery(profileQueryOptions());
  const { logOut, isLoggingOut } = useLogOut();

  return <ProfileView profile={profile} onLogOut={logOut} isLoggingOut={isLoggingOut} />;
}
