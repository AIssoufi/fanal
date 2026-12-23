import { Button } from '@fanal/ui';

import { LegalLinks } from '../../../../components/LegalLinks/LegalLinks';
import type { ProfileResponse } from '../../../../api/types';
import { PROFILE_FORM_ID } from '../../constants/forms';
import { PageHeader } from '../../../../components/PageHeader/PageHeader';
import { PAGES } from '../../../../router/constants';
import type { AccountDeletionOutcome } from '../../../../router/types';
import { PROFILE_TEXTS } from '../../constants/texts';
import { getTimeZoneOptions } from '../../utils/dates';
import { useProfileForm } from './hooks/useProfileForm/useProfileForm';
import { DeleteAccountCard } from './DeleteAccountCard/DeleteAccountCard';
import { DemoAccessCard } from './DemoAccessCard/DemoAccessCard';
import { DemoDeletionCard } from './DemoDeletionCard/DemoDeletionCard';
import { DemoNotificationsCard } from './DemoNotificationsCard/DemoNotificationsCard';
import { DemoPasswordCard } from './DemoPasswordCard/DemoPasswordCard';
import { InformationCard } from './InformationCard/InformationCard';
import { PasswordCard } from './PasswordCard/PasswordCard';
import * as styles from './ProfileView.css';
import { SessionCard } from './SessionCard/SessionCard';

/** Props of {@link ProfileView}. */
export interface ProfileViewProps {
  /** Profile of the signed-in user, as the API answers it. The cards start empty without it. */
  profile?: ProfileResponse;
  /**
   * Current date, which gives the offsets of the time zones, the age of the password and the
   * date of the session.
   *
   * @default new Date()
   */
  now?: Date;
  /** Signs the user out, from the "Session" card. */
  onLogOut?: () => unknown;
  /** Whether a sign-out is on its way, which disables its button. */
  isLoggingOut?: boolean;
  /** Role of the user in the workspace of the session, which the profile of the demo shows. */
  role?: unknown;
  /** Whether the posts of the user go through a review, which the profile of the demo shows. */
  requiresReview?: boolean;
  /**
   * Outcome of the proof with Google of a user who deletes their account, from the address of the
   * page: it opens the dialog again.
   */
  deletionOutcome?: AccountDeletionOutcome;
  /** Takes the outcome out of the address once it is read. */
  onDeletionOutcomeRead?: () => void;
}

/**
 * Content of the "Mon profil" page, from the Profile mockup: the header and its "Enregistrer"
 * button, then the "Informations" card on the left and, on the right, the "Mot de passe",
 * "Session" and "Supprimer mon compte" cards. The columns stack on a narrow screen. "Notifications par e-mail" is left out
 * until the app sends those e-mails (agreed with Adam, T08c). An account without a password,
 * created with Google, gets the "Mot de passe" card that offers to choose one (decision on #148).
 *
 * The profile of Visiteur Démo follows the DemoProfile mockup: the address is locked, a card tells
 * that no e-mail leaves the demo, « Votre accès à la démo » gives the role from the session, the
 * password card has no form, the session card leaves the demo, and the account cannot be deleted.
 */
export function ProfileView({
  profile,
  now = new Date(),
  onLogOut,
  isLoggingOut = false,
  role,
  requiresReview = false,
  deletionOutcome,
  onDeletionOutcomeRead,
}: ProfileViewProps) {
  const { form, isSaved, formError, submit } = useProfileForm({ profile });
  const timeZoneOptions = getTimeZoneOptions({ current: profile?.time_zone, date: now });
  const isDemo = profile?.is_demo === true;
  const canDeleteAccount = profile !== undefined && !isDemo;

  return (
    <div className={styles.page}>
      <PageHeader
        eyebrow={PROFILE_TEXTS.eyebrow}
        title={PAGES.profile.title}
        actions={
          <>
            <span role="status" className={styles.status}>
              {isSaved ? PROFILE_TEXTS.saved : ''}
            </span>
            <Button
              type="submit"
              form={PROFILE_FORM_ID}
              variant="primary"
              disabled={form.formState.isSubmitting}
            >
              {PROFILE_TEXTS.save}
            </Button>
          </>
        }
      />
      <div className={styles.columns}>
        <div className={styles.main}>
          <InformationCard
            form={form}
            avatarName={profile?.name}
            timeZoneOptions={timeZoneOptions}
            formError={formError}
            onSubmit={submit}
            isDemo={isDemo}
          />
          {isDemo && <DemoNotificationsCard />}
        </div>
        <aside className={styles.aside}>
          {isDemo && <DemoAccessCard role={role} requiresReview={requiresReview} />}
          {isDemo ? (
            <DemoPasswordCard />
          ) : (
            <PasswordCard
              passwordChangedAt={profile?.password_changed_at}
              hasPassword={profile?.has_password}
              now={now}
            />
          )}
          <SessionCard
            startedAt={profile?.session_started_at}
            timeZone={profile?.time_zone}
            now={now}
            onLogOut={onLogOut}
            isLoggingOut={isLoggingOut}
            isDemo={isDemo}
          />
          {isDemo && <DemoDeletionCard />}
          {canDeleteAccount && (
            <DeleteAccountCard
              name={profile.name}
              email={profile.email}
              hasPassword={profile.has_password}
              outcome={deletionOutcome}
              onOutcomeRead={onDeletionOutcomeRead}
            />
          )}
        </aside>
      </div>
      <LegalLinks align="start" hasFullPrivacyName />
    </div>
  );
}
