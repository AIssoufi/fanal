import { LEGAL_TEXTS } from '../constants/texts';
import type { LegalBarWay } from './types';

/** Height of the top bar from a tablet, as the LegalNotice mockup; no token holds it. */
export const LEGAL_BAR_HEIGHT = '72px';

/** Height of the top bar on a phone, as the MobileLegal mockup. */
export const LEGAL_PHONE_BAR_HEIGHT = '64px';

/** Way of a visitor, to the sign-in, from the LegalNotice, Privacy and MobileLegal mockups. */
export const VISITOR_WAY: LegalBarWay = {
  to: '/connexion',
  brandLabel: LEGAL_TEXTS.brandLabel,
  button: LEGAL_TEXTS.logIn,
};

/** Way of a signed-in member, back to the app (decisions of December 6). */
export const MEMBER_WAY: LegalBarWay = {
  to: '/',
  brandLabel: LEGAL_TEXTS.memberBrandLabel,
  button: LEGAL_TEXTS.backToApp,
};
