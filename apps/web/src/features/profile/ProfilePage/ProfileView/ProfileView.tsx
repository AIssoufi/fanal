import { Button } from '@fanal/ui';

import type { ProfileResponse } from '../../../../api/types';
import { PROFILE_FORM_ID } from '../../constants/forms';
import { PageHeader } from '../../../../components/PageHeader/PageHeader';
import { PAGES } from '../../../../router/constants';
import { PROFILE_TEXTS } from '../../constants/texts';
import { getTimeZoneOptions } from '../../utils/dates';
import { useProfileForm } from './hooks/useProfileForm/useProfileForm';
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
}

/**
 * Content of the "Mon profil" page, from the Profile mockup: the header and its "Enregistrer"
 * button, then the "Informations" card on the left and, on the right, the "Mot de passe" and
 * "Session" cards. The columns stack on a narrow screen. "Notifications par e-mail" is left out
 * until the app sends those e-mails (agreed with Adam, T08c).
 */
export function ProfileView({
  profile,
  now = new Date(),
  onLogOut,
  isLoggingOut = false,
}: ProfileViewProps) {
  const { form, isSaved, formError, submit } = useProfileForm({ profile });
  const timeZoneOptions = getTimeZoneOptions({ current: profile?.time_zone, date: now });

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
          />
        </div>
        <aside className={styles.aside}>
          <PasswordCard passwordChangedAt={profile?.password_changed_at} now={now} />
          <SessionCard
            startedAt={profile?.session_started_at}
            timeZone={profile?.time_zone}
            now={now}
            onLogOut={onLogOut}
            isLoggingOut={isLoggingOut}
          />
        </aside>
      </div>
    </div>
  );
}
