import { Button, buttonRecipe, Callout, Dialog, Icon, TextField } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';
import { useStore } from 'zustand';

import { sessionStore } from '../../../api/session/store';
import { isDemoSession, isPasswordlessSession } from '../../../api/session/utils';
import { FormAlert } from '../FormAlert/FormAlert';
import { GoogleButton } from '../GoogleButton/GoogleButton';
import {
  GOOGLE_FORM_KEY,
  PASSWORD_FORM_KEY,
  SESSION_EXPIRED_GOOGLE_CALLOUTS,
  SESSION_EXPIRED_TEXTS,
} from './constants';
import { useGoogleReconnect } from './hooks/useGoogleReconnect/useGoogleReconnect';
import { useReconnectForm } from './hooks/useReconnectForm/useReconnectForm';
import * as styles from './SessionExpiredDialog.css';

/**
 * Class of "Changer de compte": a link drawn as the secondary button of the kit, on the left of
 * « Se reconnecter », both on the right as the rule « Fenêtres de dialogue » asks.
 */
const CHANGE_ACCOUNT_CLASS_NAME = [
  buttonRecipe({ variant: 'secondary' }),
  styles.changeAccount,
].join(' ');

/** Forgets the expired session, before the sign-in page opens for another account. */
function forgetExpiredSession(): void {
  sessionStore.getState().closeSession();
}

/**
 * Session expired dialog, from the SessionExpired mockup: it opens over the page when the API
 * refuses to renew the session of a user who was working, and waits for an answer. "Se
 * reconnecter" signs the same account in again with its password, and the page stays as it was,
 * text being typed included. "Changer de compte" forgets that session and opens the sign-in page.
 *
 * An account without a password, created with Google, gets the state « Compte Google » of the
 * decision of 9 December 2026 on #147: its own text, no password field, and « Continuer avec
 * Google » in place of « Se reconnecter », which brings the user back to the page; the draft of
 * the tab stays, and a start that fails tells why under the account, as on the sign-in page,
 * except that `indisponible` asks to try again (decision on #168).
 *
 * It follows the session store, and renders closed while no session has expired, or when the
 * expired one is a demo session, which `DemoResetDialog` takes. It sits in the layout of the
 * signed-in pages, inside the router and the data layer.
 */
export function SessionExpiredDialog() {
  const expiredSession = useStore(sessionStore, (state) => state.expiredSession);
  const formId = useId();
  // A demo session gets the dialog « La démo a été remise à zéro » instead: it has no password.
  const hasExpired = expiredSession !== null && !isDemoSession(expiredSession);
  const reconnectsWithGoogle = hasExpired && isPasswordlessSession(expiredSession);
  const reconnectsWithPassword = hasExpired && !reconnectsWithGoogle;
  const { form, formError, submit } = useReconnectForm({
    expiredSession: reconnectsWithPassword ? expiredSession : null,
  });
  const {
    start: startGoogle,
    isStarting: isGoogleStarting,
    error: googleError,
    buttonRef: googleButtonRef,
  } = useGoogleReconnect({ expiredSession: reconnectsWithGoogle ? expiredSession : null });
  const { errors, isSubmitting } = form.formState;
  const googleCallout =
    googleError === undefined ? undefined : SESSION_EXPIRED_GOOGLE_CALLOUTS[googleError];

  return (
    <Dialog
      open={hasExpired}
      alert
      size="sm"
      title={SESSION_EXPIRED_TEXTS.title}
      description={
        reconnectsWithGoogle
          ? SESSION_EXPIRED_TEXTS.googleDescription
          : SESSION_EXPIRED_TEXTS.description
      }
      icon={
        <span className={styles.mark}>
          <Icon name="clock" />
        </span>
      }
      actions={
        <>
          <Link
            to="/connexion"
            className={CHANGE_ACCOUNT_CLASS_NAME}
            onClick={forgetExpiredSession}
          >
            {SESSION_EXPIRED_TEXTS.changeAccount}
          </Link>
          {reconnectsWithGoogle ? (
            <GoogleButton
              ref={googleButtonRef}
              type="submit"
              form={formId}
              isStarting={isGoogleStarting}
            />
          ) : (
            <Button type="submit" form={formId} variant="primary" disabled={isSubmitting}>
              {SESSION_EXPIRED_TEXTS.reconnect}
            </Button>
          )}
        </>
      }
    >
      {reconnectsWithGoogle ? (
        // Its own key, so that React never reuses the uncontrolled fields of the other form.
        <form
          key={GOOGLE_FORM_KEY}
          id={formId}
          noValidate
          className={styles.form}
          onSubmit={startGoogle}
        >
          <TextField
            name="email"
            label={SESSION_EXPIRED_TEXTS.accountLabel}
            type="email"
            readOnly
            autoComplete="username"
            value={expiredSession.user.email}
          />
          <Callout message={googleCallout?.message} tone={googleCallout?.tone} />
        </form>
      ) : (
        <form
          key={PASSWORD_FORM_KEY}
          id={formId}
          noValidate
          className={styles.form}
          onSubmit={(event) => void submit(event)}
        >
          <TextField
            {...form.register('email')}
            label={SESSION_EXPIRED_TEXTS.accountLabel}
            type="email"
            readOnly
            autoComplete="username"
            error={errors.email?.message}
          />
          <TextField
            {...form.register('password')}
            label={SESSION_EXPIRED_TEXTS.passwordLabel}
            type="password"
            autoComplete="current-password"
            error={errors.password?.message}
          />
          <FormAlert>{formError}</FormAlert>
        </form>
      )}
    </Dialog>
  );
}
