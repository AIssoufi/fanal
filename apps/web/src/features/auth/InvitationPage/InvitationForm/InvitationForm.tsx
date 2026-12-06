import { Button, Callout, TextField } from '@fanal/ui';
import { useNavigate } from '@tanstack/react-router';
import { useId, useState } from 'react';

import type { InvitationPreviewResponse, SessionResponse } from '../../../../api/types';
import { CheckboxField } from '../../../../components/CheckboxField/CheckboxField';
import { useFocusOnMount } from '../../../../hooks/useFocusOnMount/useFocusOnMount';
import { useToast } from '../../../../hooks/useToast/useToast';
import { AuthLink } from '../../AuthLink/AuthLink';
import { AFTER_LOGIN_PATH, SERVER_ERROR_TYPE } from '../../constants/forms';
import { NewPasswordField } from '../../NewPasswordField/NewPasswordField';
import { PasswordInput } from '../../PasswordInput/PasswordInput';
import { TERMS_CHECKBOX_NAME } from '../../TermsLabel/constants';
import { TermsLabel } from '../../TermsLabel/TermsLabel';
import type { InvitationField } from '../../types';
import { INVITATION_TEXTS } from '../constants';
import { InvitationSummary } from '../InvitationSummary/InvitationSummary';
import {
  formatInvitationSubtitle,
  formatInvitationTitle,
  formatValidityLine,
  formatWelcomeToast,
} from '../utils';
import { useInvitationForm } from './hooks/useInvitationForm/useInvitationForm';
import { InvitationRefusalBox } from './InvitationRefusalBox/InvitationRefusalBox';
import * as styles from './InvitationForm.css';

/** Props of {@link InvitationForm}. */
export interface InvitationFormProps {
  /** Token of the link, from the `jeton` parameter of the page. */
  token?: string;
  /** Invitation of the link, as the API told it. The form renders nothing without one. */
  invitation?: InvitationPreviewResponse;
  /**
   * Whether the title takes the focus when it appears, as when the form replaces a step whose
   * button the user pressed.
   *
   * @default false
   */
  autoFocus?: boolean;
  /** Called when the API refuses the link on sending, to tell that it no longer works. */
  onInvalidLink?: () => unknown;
}

/**
 * Form of the page of an invitation, from the Invitation mockup: "Rejoindre" and the workspace,
 * who invites and with which role, the summary of the invitation, then the address of the
 * invitation, read only. A new address gives a name, a new password with its rules and accepts
 * the terms, then « Créer mon compte »; the address of an account, told so first, gives its
 * password, with « Mot de passe oublié ? », then « Se connecter et rejoindre ». The button waits
 * until every rule is met and tells what is missing, then reads « Création du compte… » while it
 * sends. The errors of a sending show under it; the last line tells until when the link works.
 * Once accepted, the dashboard opens, in the workspace, with « Bienvenue dans Maison Lumen ».
 */
export function InvitationForm({
  token = '',
  invitation,
  autoFocus = false,
  onInvalidLink,
}: InvitationFormProps) {
  const navigate = useNavigate();
  const titleRef = useFocusOnMount<HTMLHeadingElement>(autoFocus);
  const [shownAt] = useState(() => Date.now());
  const { showToast } = useToast();
  const blockerId = useId();
  const hasAccount = invitation?.has_account === true;

  /**
   * Opens the dashboard of the new member, then welcomes them there.
   *
   * @param session Session that the acceptance opened.
   */
  const welcome = async (session: SessionResponse) => {
    await navigate({ to: AFTER_LOGIN_PATH });
    showToast(formatWelcomeToast(session));
  };
  const { form, blocker, passwordChecks, formError, refusal, submit } = useInvitationForm({
    token,
    hasAccount,
    onAccepted: welcome,
    onInvalidLink,
  });
  const { errors, isSubmitting } = form.formState;

  if (!invitation) {
    return null;
  }

  /**
   * Gives the error that the API answered for a field: the rules found while typing show in the
   * line under the button, not on the fields.
   *
   * @param field Field of the form.
   * @returns The message, or `undefined`.
   */
  const serverError = (field: InvitationField): string | undefined => {
    const error = errors[field];
    return error?.type === SERVER_ERROR_TYPE ? error.message : undefined;
  };
  const subtitle = formatInvitationSubtitle({
    invitedBy: invitation.invited_by,
    role: invitation.role,
  });
  const sendingLabel = hasAccount ? INVITATION_TEXTS.loggingIn : INVITATION_TEXTS.creatingAccount;
  const sendLabel = hasAccount ? INVITATION_TEXTS.logIn : INVITATION_TEXTS.createAccount;

  return (
    <>
      <div className={styles.heading}>
        <h1 ref={titleRef} tabIndex={-1} className={styles.title}>
          {formatInvitationTitle(invitation.workspace_name)}
        </h1>
        {subtitle !== undefined && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      <InvitationSummary
        workspaceName={invitation.workspace_name}
        invitedBy={invitation.invited_by}
        role={invitation.role}
        requiresReview={invitation.requires_review}
      />
      <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
        {hasAccount && <Callout tone="neutral" message={INVITATION_TEXTS.accountNotice} />}
        <TextField
          label={INVITATION_TEXTS.emailLabel}
          hint={INVITATION_TEXTS.emailHint}
          type="email"
          autoComplete="username"
          value={invitation.email}
          readOnly
        />
        {hasAccount ? (
          <PasswordInput
            {...form.register('password')}
            label={INVITATION_TEXTS.passwordLabel}
            autoComplete="current-password"
            error={serverError('password')}
            labelAction={
              <span className={styles.forgotPassword}>
                <AuthLink to="/mot-de-passe-oublie">{INVITATION_TEXTS.forgotPassword}</AuthLink>
              </span>
            }
          />
        ) : (
          <>
            <TextField
              {...form.register('name')}
              label={INVITATION_TEXTS.nameLabel}
              autoComplete="name"
              error={serverError('name')}
            />
            <NewPasswordField
              {...form.register('password')}
              label={INVITATION_TEXTS.passwordLabel}
              checks={passwordChecks}
              error={serverError('password')}
            />
            <CheckboxField
              {...form.register('terms')}
              aria-label={TERMS_CHECKBOX_NAME}
              size="small"
            >
              <TermsLabel />
            </CheckboxField>
          </>
        )}
        <div className={styles.actions}>
          <Button
            type="submit"
            variant="primary"
            disabled={blocker !== undefined}
            isLoading={isSubmitting}
            aria-describedby={blocker === undefined ? undefined : blockerId}
            className={styles.submit}
          >
            {isSubmitting ? sendingLabel : sendLabel}
          </Button>
          {blocker !== undefined && (
            <p id={blockerId} className={styles.blocker}>
              {blocker}
            </p>
          )}
        </div>
        <Callout tone="danger" message={formError} />
        <InvitationRefusalBox refusal={refusal} invitedBy={invitation.invited_by} />
      </form>
      <p className={styles.validity}>
        {formatValidityLine({ expiresAt: invitation.expires_at, now: shownAt })}
      </p>
    </>
  );
}
