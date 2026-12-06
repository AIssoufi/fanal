import { Button, buttonRecipe, Callout } from '@fanal/ui';
import { useQuery } from '@tanstack/react-query';

import { accountsQueryOptions } from '../../../api/accounts';
import { DEMO_TEXTS } from '../../../constants/demo';
import { useLogOut } from '../../../features/auth/hooks/useLogOut/useLogOut';
import { LOG_OUT_LABEL } from '../../../features/auth/constants/messages';
import { useCanReviewPosts } from '../../../hooks/useCanReviewPosts/useCanReviewPosts';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { useHasSession } from '../../../hooks/useHasSession/useHasSession';
import { useIsDemoSession } from '../../../hooks/useIsDemoSession/useIsDemoSession';
import { useUserTimeZone } from '../../../hooks/useUserTimeZone/useUserTimeZone';
import { PAGES } from '../../../router/constants';
import { LegalLinks } from '../../LegalLinks/LegalLinks';
import { PageHeader } from '../../PageHeader/PageHeader';
import { CreateAccountLink } from '../CreateAccountLink/CreateAccountLink';
import { useDraftCount } from '../hooks/useDraftCount/useDraftCount';
import { usePendingReviewCount } from '../hooks/usePendingReviewCount/usePendingReviewCount';
import { useSessionSummary } from '../hooks/useSessionSummary/useSessionSummary';
import { APP_VERSION, DEMO_MENU_TEXTS, MENU_TEXTS } from './constants';
import * as styles from './MenuPage.css';
import { ProfileLink } from './ProfileLink/ProfileLink';
import { SectionLink } from './SectionLink/SectionLink';
import {
  countAccountsToReconnect,
  formatAlertCount,
  formatProfileMeta,
  formatVersionLine,
} from './utils';

/** Class of « Créer mon compte »: a link drawn as the secondary button of the kit, across the menu. */
const CREATE_ACCOUNT_CLASS_NAME = `${buttonRecipe({ variant: 'secondary' })} ${styles.createAccount}`;

/**
 * Menu of a phone, `/menu`, the « Menu » tab, from the MobileMenu mockup: the card of the user,
 * which leads to the profile; the other sections, with the number of drafts, the badge of the
 * accounts to reconnect and, for an admin, the posts to review; « Se déconnecter »; and the
 * version of the app. Visiteur Démo also reads the box « Démo partagée » under their card, and
 * finds « Créer mon compte » and « Quitter la démo » in place of « Se déconnecter », as in the
 * MobileDemo mockup.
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
  const isDemo = useIsDemoSession();
  const alertCount = countAccountsToReconnect({ accounts: data?.items, now: new Date(), timeZone });

  return (
    <div className={styles.page}>
      <PageHeader title={PAGES.menu.title} />
      <ProfileLink
        userName={summary?.userName}
        meta={formatProfileMeta({ workspaceName: summary?.workspaceName, role: summary?.role })}
      />
      {isDemo && (
        <Callout tone="info" title={DEMO_MENU_TEXTS.title} message={DEMO_MENU_TEXTS.message} />
      )}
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
      {isDemo ? (
        <>
          <CreateAccountLink className={CREATE_ACCOUNT_CLASS_NAME} />
          <Button
            variant="dangerOutline"
            disabled={isLoggingOut}
            className={styles.logOut}
            onClick={() => void logOut()}
          >
            {DEMO_TEXTS.leave}
          </Button>
        </>
      ) : (
        <Button
          icon="logOut"
          variant="dangerOutline"
          disabled={isLoggingOut}
          className={styles.logOut}
          onClick={() => void logOut()}
        >
          {LOG_OUT_LABEL}
        </Button>
      )}
      <LegalLinks />
      <p className={styles.version}>{formatVersionLine(APP_VERSION)}</p>
    </div>
  );
}
