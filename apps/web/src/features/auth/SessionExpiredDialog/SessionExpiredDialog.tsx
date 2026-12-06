import { Button, buttonRecipe, Dialog, Icon, TextField } from '@fanal/ui';
import { Link } from '@tanstack/react-router';
import { useId } from 'react';
import { useStore } from 'zustand';

import { sessionStore } from '../../../api/session/store';
import { isDemoSession } from '../../../api/session/utils';
import { FormAlert } from '../FormAlert/FormAlert';
import { SESSION_EXPIRED_TEXTS } from './constants';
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
 * It follows the session store, and renders closed while no session has expired, or when the
 * expired one is a demo session, which `DemoResetDialog` takes. It sits in the layout of the
 * signed-in pages, inside the router and the data layer.
 */
export function SessionExpiredDialog() {
  const expiredSession = useStore(sessionStore, (state) => state.expiredSession);
  const formId = useId();
  const { form, formError, submit } = useReconnectForm({ expiredSession });
  const { errors, isSubmitting } = form.formState;
  // A demo session gets the dialog « La démo a été remise à zéro » instead: it has no password.
  const hasExpired = expiredSession !== null && !isDemoSession(expiredSession);

  return (
    <Dialog
      open={hasExpired}
      alert
      size="sm"
      title={SESSION_EXPIRED_TEXTS.title}
      description={SESSION_EXPIRED_TEXTS.description}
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
          <Button type="submit" form={formId} variant="primary" disabled={isSubmitting}>
            {SESSION_EXPIRED_TEXTS.reconnect}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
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
    </Dialog>
  );
}
