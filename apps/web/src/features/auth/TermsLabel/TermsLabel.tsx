import { TERMS_HASH, TERMS_TEXTS } from './constants';
import { NewTabLink } from './NewTabLink/NewTabLink';

/**
 * Label of the terms checkbox of the sign-up and of an invitation: « J’accepte les conditions
 * d’utilisation et la politique de confidentialité. », whose two links lead to the terms of use
 * of the mentions légales and to the privacy policy, as the Signup and Invitation mockups. Each
 * link opens its page in a new tab, its name ending with « (nouvel onglet) », without ticking the
 * box. Give the checkbox `TERMS_CHECKBOX_NAME` as its name, so that it reads the sentence
 * alone. Must be rendered inside a router.
 */
export function TermsLabel() {
  return (
    <>
      {TERMS_TEXTS.start}{' '}
      <NewTabLink to="/mentions-legales" hash={TERMS_HASH}>
        {TERMS_TEXTS.terms}
      </NewTabLink>{' '}
      {TERMS_TEXTS.between} <NewTabLink to="/confidentialite">{TERMS_TEXTS.privacy}</NewTabLink>.
    </>
  );
}
