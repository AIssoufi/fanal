/** Parts of the label of the terms checkbox, from the Signup and Invitation mockups. */
export const TERMS_TEXTS = {
  /** Before the link to the terms of use. */
  start: 'J’accepte les',
  /** Link to the terms of use, a section of the mentions légales. */
  terms: 'conditions d’utilisation',
  /** Between the two links. */
  between: 'et la',
  /** Link to the privacy policy. */
  privacy: 'politique de confidentialité',
} as const;

/** Anchor of the terms of use in the mentions légales. */
export const TERMS_HASH = 'conditions';

/** End of the name of each link, which only screen readers read: the link opens a new tab. */
export const NEW_TAB_HINT = '(nouvel onglet)';

/** Target of the links, which open their page in a new tab, so that the form keeps its values. */
export const NEW_TAB_TARGET = '_blank';

/**
 * Name of the checkbox: the sentence of its label, without the hints of its links, which the
 * links alone tell.
 */
export const TERMS_CHECKBOX_NAME = `${TERMS_TEXTS.start} ${TERMS_TEXTS.terms} ${TERMS_TEXTS.between} ${TERMS_TEXTS.privacy}.`;
