import { useQuery } from '@tanstack/react-query';

import { profileQueryOptions } from '../../api/profile';
import type { ProfileResponse } from '../../api/types';
import { toUsableTimeZone } from '../../utils/timeZones';
import { useHasSession } from '../useHasSession/useHasSession';

/**
 * Picks the time zone of a profile, as `Intl` can use it.
 *
 * @param profile Profile of the user.
 * @returns Its time zone, or Paris when `Intl` does not know it.
 */
function selectTimeZone(profile: ProfileResponse): string {
  return toUsableTimeZone(profile.time_zone);
}

/**
 * Gives the time zone that the dates of a page follow: the one of the profile of the user, read
 * from `GET /me` and cached with the profile page. Until the profile is read, or when it cannot
 * be, the dates follow Paris, the default of the app, and a server error never shows the server
 * error page. Without an open session, it reads nothing.
 *
 * @returns An IANA time zone that `Intl` knows.
 */
export function useUserTimeZone(): string {
  const hasSession = useHasSession();
  const { data } = useQuery({
    ...profileQueryOptions(),
    select: selectTimeZone,
    enabled: hasSession,
    throwOnError: false,
  });
  return data ?? toUsableTimeZone(undefined);
}
