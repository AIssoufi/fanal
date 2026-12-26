import { Button, LogoMark, TextField } from '@fanal/ui';
import { useNavigate, useSearch } from '@tanstack/react-router';

import { LegalLinks } from '../../../components/LegalLinks/LegalLinks';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle/useDocumentTitle';
import { PAGES } from '../../../router/constants';
import { AuthLink } from '../AuthLink/AuthLink';
import { CheckboxField } from '../../../components/CheckboxField/CheckboxField';
import { AFTER_LOGIN_PATH } from '../constants/forms';
import { FormAlert } from '../FormAlert/FormAlert';
import { DeletionResultMessage } from './DeletionResultMessage/DeletionResultMessage';
import { BrandPanel } from './BrandPanel/BrandPanel';
import { LOGIN_TEXTS } from './constants';
import { DemoBox } from './DemoBox/DemoBox';
import { GoogleSignIn } from './GoogleSignIn/GoogleSignIn';
import { useDeletionResult } from './hooks/useDeletionResult/useDeletionResult';
import { useLoginForm } from '../hooks/useLoginForm/useLoginForm';
import * as styles from './LoginPage.css';
import { PasswordInput } from '../PasswordInput/PasswordInput';

/**
 * Sign-in page (`/connexion`), from the Login mockup: the brand panel, then "Continuer avec
 * Google" and its separator, the form with the address, the password and "Rester connecté sur cet
 * ordinateur", then the box "Découvrir sans compte". Phones show the form alone, under a small
 * brand, as in the structure of MobileLogin. The fields are checked with the rules of the API when
 * sent; once signed in, the app opens the page of the `retour` parameter, which a signed-in page
 * asked for without a session left there, or else the dashboard. The sign-in with Google takes
 * the box and the page of `retour` with it, and tells under its button why it failed when the API
 * sends the browser back with `echec`. "Essayer la démo" always opens the dashboard: the page of
 * `retour` belongs to another account. Right after the deletion of an account, « Compte supprimé »,
 * or « Suppression à vérifier » when no answer confirmed it, takes the place of the welcome, once.
 */
export function LoginPage() {
  useDocumentTitle(PAGES.login.documentTitle);
  const navigate = useNavigate();
  const { retour, echec } = useSearch({ from: '/public/connexion' });
  const { form, formError, submit } = useLoginForm({
    onSignedIn: () => navigate({ href: retour ?? AFTER_LOGIN_PATH, replace: true }),
  });
  const { errors, isSubmitting } = form.formState;
  const deletionResult = useDeletionResult();
  const openDashboard = () => navigate({ href: AFTER_LOGIN_PATH, replace: true });

  return (
    <div className={styles.page}>
      <BrandPanel />
      <div className={styles.formSide}>
        <div className={styles.content}>
          <div className={styles.phoneBrand}>
            <LogoMark />
            Fanal
          </div>
          <div className={styles.heading}>
            <h1 className={styles.title}>{PAGES.login.title}</h1>
            {deletionResult === null && <p className={styles.subtitle}>{LOGIN_TEXTS.subtitle}</p>}
          </div>
          {deletionResult !== null && <DeletionResultMessage result={deletionResult} />}
          <GoogleSignIn
            getRemember={() => form.getValues('remember')}
            returnPath={retour}
            failure={echec}
          />
          <form noValidate className={styles.form} onSubmit={(event) => void submit(event)}>
            <TextField
              {...form.register('email')}
              label={LOGIN_TEXTS.emailLabel}
              type="email"
              autoComplete="email"
              error={errors.email?.message}
            />
            <PasswordInput
              {...form.register('password')}
              autoComplete="current-password"
              error={errors.password?.message}
              labelAction={
                <span className={styles.forgotPassword}>
                  <AuthLink to="/mot-de-passe-oublie">{LOGIN_TEXTS.forgotPassword}</AuthLink>
                </span>
              }
            />
            <CheckboxField {...form.register('remember')}>{LOGIN_TEXTS.remember}</CheckboxField>
            <Button
              type="submit"
              variant="primary"
              disabled={isSubmitting}
              className={styles.submit}
            >
              {LOGIN_TEXTS.submit}
            </Button>
            <FormAlert>{formError}</FormAlert>
          </form>
          <DemoBox onOpened={openDashboard} />
          <p className={styles.switchAccount}>
            {LOGIN_TEXTS.noAccount} <AuthLink to="/inscription">{LOGIN_TEXTS.signUp}</AuthLink>
          </p>
          <LegalLinks />
        </div>
      </div>
    </div>
  );
}
