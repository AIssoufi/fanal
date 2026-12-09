import { Button, Callout, TextField } from '@fanal/ui';
import { useId } from 'react';

import type { GoogleSignUpResponse } from '../../../../api/types';
import { CheckboxField } from '../../../../components/CheckboxField/CheckboxField';
import { SERVER_ERROR_TYPE } from '../../constants/forms';
import { SIGNUP_TEXTS } from '../../SignupPage/constants';
import { TERMS_CHECKBOX_NAME } from '../../TermsLabel/constants';
import { TermsLabel } from '../../TermsLabel/TermsLabel';
import type { GoogleSignupField } from '../../types';
import { GOOGLE_SIGNUP_TEXTS } from '../constants';
import { GoogleIdentityBox } from '../GoogleIdentityBox/GoogleIdentityBox';
import { SignupEnd } from '../SignupEnd/SignupEnd';
import { useGoogleSignupForm } from './hooks/useGoogleSignupForm/useGoogleSignupForm';
import * as styles from './GoogleSignupForm.css';

/** Props of {@link GoogleSignupForm}. */
export interface GoogleSignupFormProps {
  /** Google account that signs up: its address, and its name or `null`. */
  account?: GoogleSignUpResponse;
  /** Called once the account is created and its session open, to leave the page. */
  onSignedUp?: () => unknown;
}

/**
 * Form of the step of the sign-up with Google, under its title: the box of the Google account,
 * « Prénom et nom » only when Google gave no name, the name of the brand, the box of the terms and
 * « Créer mon compte ». As Signup, the button waits until every rule is met and tells what is
 * missing under it; while the API creates the account, it turns grey and says « Création du
 * compte… ». A lost network or a 429 shows above the box of the account, the form kept; an
 * expired sign-up or a taken address replace the form with the way back to the sign-in.
 */
export function GoogleSignupForm({ account, onSignedUp }: GoogleSignupFormProps) {
  const blockerId = useId();
  const asksName = !account?.name;
  const { form, blocker, formError, endError, submit } = useGoogleSignupForm({
    asksName,
    onSignedUp,
  });
  const { errors, isSubmitting } = form.formState;

  /**
   * Gives the error that the API answered for a field: the rules found while typing show in the
   * line under the button, not on the fields.
   *
   * @param field Field of the form.
   * @returns The message, or `undefined`.
   */
  const serverError = (field: GoogleSignupField): string | undefined => {
    const error = errors[field];
    return error?.type === SERVER_ERROR_TYPE ? error.message : undefined;
  };

  if (endError !== undefined) {
    return <SignupEnd message={endError} />;
  }
  // The terms refused by the API, which the button waits for, can only come from a page out of
  // date: they show in the line under the button, as the box left unticked.
  const helpLine = blocker ?? serverError('terms');

  return (
    <>
      <Callout message={formError} tone="danger" />
      <GoogleIdentityBox name={account?.name} email={account?.email} />
      <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
        {asksName && (
          <TextField
            {...form.register('name')}
            label={SIGNUP_TEXTS.nameLabel}
            autoComplete="name"
            error={serverError('name')}
          />
        )}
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
            isLoading={isSubmitting}
            disabled={blocker !== undefined}
            aria-describedby={helpLine === undefined ? undefined : blockerId}
            className={styles.submit}
          >
            {isSubmitting ? GOOGLE_SIGNUP_TEXTS.submitting : SIGNUP_TEXTS.submit}
          </Button>
          {helpLine !== undefined && (
            <p id={blockerId} className={styles.blocker}>
              {helpLine}
            </p>
          )}
        </div>
      </form>
    </>
  );
}
