import { Button, TextField } from '@fanal/ui';
import { useNavigate } from '@tanstack/react-router';
import { useId } from 'react';

import { LegalLinks } from '../../../components/LegalLinks/LegalLinks';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { AuthCardPage } from '../AuthCardPage/AuthCardPage';
import { AuthLink } from '../AuthLink/AuthLink';
import { CheckboxField } from '../../../components/CheckboxField/CheckboxField';
import { AFTER_SIGNUP_PATH, SERVER_ERROR_TYPE } from '../constants/forms';
import { FormAlert } from '../FormAlert/FormAlert';
import type { SignupField } from '../types';
import { SIGNUP_TEXTS } from './constants';
import { useSignupForm } from './hooks/useSignupForm/useSignupForm';
import { NewPasswordField } from '../NewPasswordField/NewPasswordField';
import { TERMS_CHECKBOX_NAME } from '../TermsLabel/constants';
import { TermsLabel } from '../TermsLabel/TermsLabel';
import * as styles from './SignupPage.css';

/**
 * Sign-up page (`/inscription`), from the Signup mockup: the name, the address, the password with
 * its rules, the name of the brand and the terms. As the mockup, the button waits until every
 * rule is met and tells what is missing under it; the fields only show the errors the API
 * answered, such as a taken address. Once the account is created, the app opens the accounts
 * page, where the user connects their social accounts.
 *
 * The terms of use and the privacy policy become links once their pages exist (ticket T23).
 */
export function SignupPage() {
  useDocumentTitle(PAGES.signup.documentTitle);
  const navigate = useNavigate();
  const blockerId = useId();
  const { form, blocker, passwordChecks, formError, submit } = useSignupForm({
    onSignedUp: () => navigate({ to: AFTER_SIGNUP_PATH }),
  });
  const { errors, isSubmitting } = form.formState;

  /**
   * Gives the error that the API answered for a field: the rules found while typing show in the
   * line under the button, not on the fields.
   *
   * @param field Field of the form.
   * @returns The message, or `undefined`.
   */
  const serverError = (field: SignupField): string | undefined => {
    const error = errors[field];
    return error?.type === SERVER_ERROR_TYPE ? error.message : undefined;
  };

  return (
    <AuthCardPage width="wide" footer={<LegalLinks />}>
      <div className={styles.heading}>
        <h1 className={styles.title}>{PAGES.signup.title}</h1>
        <p className={styles.subtitle}>{SIGNUP_TEXTS.subtitle}</p>
      </div>
      <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
        <TextField
          {...form.register('name')}
          label={SIGNUP_TEXTS.nameLabel}
          autoComplete="name"
          error={serverError('name')}
        />
        <TextField
          {...form.register('email')}
          label={SIGNUP_TEXTS.emailLabel}
          type="email"
          autoComplete="email"
          error={serverError('email')}
        />
        <NewPasswordField
          {...form.register('password')}
          label={SIGNUP_TEXTS.passwordLabel}
          checks={passwordChecks}
          error={serverError('password')}
        />
        <TextField
          {...form.register('workspaceName')}
          label={SIGNUP_TEXTS.workspaceLabel}
          autoComplete="organization"
          hint={SIGNUP_TEXTS.workspaceHint}
          error={serverError('workspaceName')}
        />
        <CheckboxField {...form.register('terms')} aria-label={TERMS_CHECKBOX_NAME} size="small">
          <TermsLabel />
        </CheckboxField>
        <div className={styles.actions}>
          <Button
            type="submit"
            variant="primary"
            disabled={blocker !== undefined || isSubmitting}
            aria-describedby={blocker === undefined ? undefined : blockerId}
            className={styles.submit}
          >
            {SIGNUP_TEXTS.submit}
          </Button>
          {blocker !== undefined && (
            <p id={blockerId} className={styles.blocker}>
              {blocker}
            </p>
          )}
        </div>
        <FormAlert>{formError}</FormAlert>
      </form>
      <p className={styles.switchAccount}>
        {SIGNUP_TEXTS.hasAccount} <AuthLink to="/connexion">{SIGNUP_TEXTS.logIn}</AuthLink>
      </p>
    </AuthCardPage>
  );
}
