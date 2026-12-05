import type { LegalPlaceholderPart } from '../types';

/** Mark of a text that Adam has to write, as the LegalNotice and Privacy mockups show it. */
const TO_COMPLETE = '[À COMPLÉTER PAR ADAM]';

/** Mark of a postal address that Adam has to write. */
const ADDRESS_TO_COMPLETE = '[ADRESSE À COMPLÉTER PAR ADAM]';

/**
 * Every text of the legal pages that Adam has yet to write, in one place, shown as it is until he
 * replaces it: the pages read them from here, by what they stand for.
 */
export const LEGAL_PLACEHOLDERS = {
  /** Mentions légales, « Éditeur »: the postal address of the publisher. */
  postalAddress: { kind: 'placeholder', text: TO_COMPLETE },
  /** Mentions légales, « Hébergement »: the address of Cloudflare. */
  cloudflareAddress: { kind: 'placeholder', text: ADDRESS_TO_COMPLETE },
  /** Mentions légales, « Hébergement »: the address of Google Cloud Run. */
  cloudRunAddress: { kind: 'placeholder', text: ADDRESS_TO_COMPLETE },
  /** Mentions légales, « Hébergement »: the address of Neon. */
  neonAddress: { kind: 'placeholder', text: ADDRESS_TO_COMPLETE },
  /** Mentions légales, « Conditions d’utilisation »: the other rules and limits of liability. */
  otherRules: { kind: 'placeholder', text: TO_COMPLETE },
  /** Confidentialité, « Les données traitées »: the legal basis of the processing. */
  legalBasis: { kind: 'placeholder', text: TO_COMPLETE },
  /** Confidentialité, « Qui les héberge »: the transfers out of the European Union. */
  transfers: { kind: 'placeholder', text: TO_COMPLETE },
  /** Confidentialité, « Combien de temps »: how long accounts and posts are kept. */
  accountRetention: { kind: 'placeholder', text: TO_COMPLETE },
  /** Confidentialité, « Combien de temps »: how long the error logs of Sentry are kept. */
  errorLogRetention: { kind: 'placeholder', text: TO_COMPLETE },
  /** Confidentialité, « Vos droits »: how to delete one's account from the app. */
  accountDeletion: { kind: 'placeholder', text: TO_COMPLETE },
} as const satisfies Record<string, LegalPlaceholderPart>;
