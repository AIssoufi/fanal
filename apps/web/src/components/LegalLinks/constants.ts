/** Ways to align the legal links: centered under a form or a menu, or at the start of a page. */
export const LEGAL_LINKS_ALIGNS = ['center', 'start'] as const;

/** Texts of the legal links, from the Login, Signup, Profile and MobileMenu mockups. */
export const LEGAL_LINKS_TEXTS = {
  /** Name of the navigation landmark. */
  label: 'Informations légales',
  /** Link to the mentions légales. */
  legalNotice: 'Mentions légales',
  /** Short link to the privacy policy, under the forms and in the phone menu. */
  privacy: 'Confidentialité',
  /** Full link to the privacy policy, at the bottom of the profile. */
  privacyFull: 'Politique de confidentialité',
} as const;
