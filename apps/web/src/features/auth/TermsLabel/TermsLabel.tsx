import { Link } from '@tanstack/react-router';

import { textLink } from '../../../styles/links.css';
import { TERMS_HASH, TERMS_TEXTS } from './constants';

/**
 * Label of the terms checkbox of the sign-up and of an invitation: « J’accepte les conditions
 * d’utilisation et la politique de confidentialité. », whose two links lead to the terms of use
 * of the mentions légales and to the privacy policy, as the Signup and Invitation mockups. A
 * press on a link opens its page without ticking the box. Must be rendered inside a router.
 */
export function TermsLabel() {
  return (
    <>
      {TERMS_TEXTS.start}{' '}
      <Link to="/mentions-legales" hash={TERMS_HASH} className={textLink}>
        {TERMS_TEXTS.terms}
      </Link>{' '}
      {TERMS_TEXTS.between}{' '}
      <Link to="/confidentialite" className={textLink}>
        {TERMS_TEXTS.privacy}
      </Link>
      .
    </>
  );
}
