import { Button, TextField } from '@fanal/ui';
import { useNavigate } from '@tanstack/react-router';
import { useId } from 'react';

import type { InvitationPreviewResponse } from '../../../../api/types';
import { CheckboxField } from '../../../../components/CheckboxField/CheckboxField';
import { AuthLink } from '../../AuthLink/AuthLink';
import { AFTER_LOGIN_PATH, SERVER_ERROR_TYPE } from '../../constants/forms';
import { FormAlert } from '../../FormAlert/FormAlert';
import { NewPasswordField } from '../../NewPasswordField/NewPasswordField';
import { PasswordInput } from '../../PasswordInput/PasswordInput';
import type { InvitationField } from '../../types';
import { INVITATION_TEXTS } from '../constants';
import { formatInvitationSubtitle, formatInvitationTitle } from '../utils';
import { useInvitationForm } from './hooks/useInvitationForm/useInvitationForm';
import * as styles from './InvitationForm.css';

/** Props of {@link InvitationForm}. */
export interface InvitationFormProps {
  /** Token of the link, from the `jeton` parameter of the page. */
  token?: string;
  /** Invitation of the link, as the API told it. The form renders nothing without one. */
  invitation?: InvitationPreviewResponse;
  /** Called when the API refuses the link on sending, to tell that it no longer works. */
  onInvalidLink?: () => unknown;
}

/**
 * Form of the page of an invitation, with the structure of the Signup mockup: "Rejoindre" and the
 * workspace, who invites and with which role, then the address of the invitation, read only. A
 * new address gives a name, a new password with its rules and accepts the terms, then "Créer mon
 * compte"; the address of an account gives its password, with "Mot de passe oublié ?", then "Se
 * connecter". The button waits until every rule is met and tells what is missing. Once accepted,
 * the dashboard opens, in the workspace.
 */
export function InvitationForm({ token = '', invitation, onInvalidLink }: InvitationFormProps) {
  const navigate = useNavigate();
  const blockerId = useId();
  const hasAccount = invitation?.has_account === true;
  const { form, blocker, passwordChecks, formError, submit } = useInvitationForm({
    token,
    hasAccount,
    onAccepted: () => navigate({ to: AFTER_LOGIN_PATH }),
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

  return (
    <>
      <div className={styles.heading}>
        <h1 className={styles.title}>{formatInvitationTitle(invitation.workspace_name)}</h1>
        {subtitle !== undefined && <p className={styles.subtitle}>{subtitle}</p>}
      </div>
      <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
        <TextField
          label={INVITATION_TEXTS.emailLabel}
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
            <CheckboxField {...form.register('terms')} size="small">
              {INVITATION_TEXTS.terms}
            </CheckboxField>
          </>
        )}
        <div className={styles.actions}>
          <Button
            type="submit"
            variant="primary"
            disabled={blocker !== undefined || isSubmitting}
            aria-describedby={blocker === undefined ? undefined : blockerId}
            className={styles.submit}
          >
            {hasAccount ? INVITATION_TEXTS.logIn : INVITATION_TEXTS.createAccount}
          </Button>
          {blocker !== undefined && (
            <p id={blockerId} className={styles.blocker}>
              {blocker}
            </p>
          )}
        </div>
        <FormAlert>{formError}</FormAlert>
      </form>
    </>
  );
}
