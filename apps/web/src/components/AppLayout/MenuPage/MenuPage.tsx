import { Button } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';

import { accountsQueryOptions } from '../../../api/accounts';
import { useLogOut } from '../../../features/auth/hooks/useLogOut/useLogOut';
import { LOG_OUT_LABEL } from '../../../features/auth/constants/messages';
import { useCanReviewPosts } from '../../../hooks/useCanReviewPosts/useCanReviewPosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { PageHeader } from '../../PageHeader/PageHeader';
import { useDraftCount } from '../hooks/useDraftCount/useDraftCount';
import { usePendingReviewCount } from '../hooks/usePendingReviewCount/usePendingReviewCount';
import { useSessionSummary } from '../hooks/useSessionSummary/useSessionSummary';
import { APP_VERSION, MENU_TEXTS } from './constants';
import * as styles from './MenuPage.css';
import { ProfileLink } from './ProfileLink/ProfileLink';
import { SectionLink } from './SectionLink/SectionLink';
import {
  countAccountsToReconnect,
  formatAlertCount,
  formatProfileMeta,
  formatVersionLine,
} from './utils';

/**
 * Menu of a phone, `/menu`, the « Menu » tab, from the MobileMenu mockup: the card of the user,
 * which leads to the profile; the other sections, with the number of drafts, the badge of the
 * accounts to reconnect and, for an admin, the posts to review; « Se déconnecter »; and the
 * version of the app.
 */
export function MenuPage() {
  useDocumentTitle(PAGES.menu.documentTitle);
  const summary = useSessionSummary();
  const draftCount = useDraftCount();
  const canReviewPosts = useCanReviewPosts();
  const pendingReviewCount = usePendingReviewCount();
  const hasSession = useHasSession();
  const timeZone = useUserTimeZone();
  const { data } = useQuery({
    ...accountsQueryOptions(),
    enabled: hasSession,
    throwOnError: false,
  });
  const { logOut, isLoggingOut } = useLogOut();
  const alertCount = countAccountsToReconnect({ accounts: data?.items, now: new Date(), timeZone });

  return (
    <div className={styles.page}>
      <PageHeader title={PAGES.menu.title} />
      <ProfileLink
        userName={summary?.userName}
        meta={formatProfileMeta({ workspaceName: summary?.workspaceName, role: summary?.role })}
      />
      <nav aria-label={MENU_TEXTS.sections} className={styles.sections}>
        <SectionLink to="/brouillons" label={MENU_TEXTS.drafts} icon="edit" count={draftCount} />
        <SectionLink
          to="/comptes"
          label={MENU_TEXTS.accounts}
          icon="users"
          alert={formatAlertCount(alertCount)}
        />
        {canReviewPosts && (
          <SectionLink
            to="/validation"
            label={MENU_TEXTS.review}
            icon="check"
            count={pendingReviewCount}
          />
        )}
        <SectionLink to="/profil" label={MENU_TEXTS.settings} icon="settings" />
      </nav>
      <Button
        icon="logOut"
        disabled={isLoggingOut}
        className={styles.logOut}
        onClick={() => void logOut()}
      >
        {LOG_OUT_LABEL}
      </Button>
      <p className={styles.version}>{formatVersionLine(APP_VERSION)}</p>
    </div>
  );
}
