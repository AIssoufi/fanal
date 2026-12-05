import type { AccountResponse } from '../../api/types';

/** An account that Fanal can publish with, and whose end, if any, is not near. */
export interface ConnectedState {
  /** Kind of the state. */
  kind: 'connected';
}

/** An account whose token ends soon: it asks to be reconnected before that day. */
export interface ExpiringState {
  /** Kind of the state. */
  kind: 'expiring';
  /** Days left before the end, counted on the calendar of the user: 0 today, 1 tomorrow. */
  days: number;
}

/** An account whose token ended: Fanal no longer publishes with it until it is reconnected. */
export interface ExpiredState {
  /** Kind of the state. */
  kind: 'expired';
}

/** How the connection of an account stands now, as its card and the Reconnect dialog tell it. */
export type ConnectionState = ConnectedState | ExpiringState | ExpiredState;

/**
 * Account as its expiry reads it: its status, and the end of its token, which an older API may
 * leave out.
 */
export interface ExpiringAccount {
  /** Status of the account, as the API saved it. */
  status: AccountResponse['status'];
  /** End of its token, in ISO 8601; none when it lasts or is not given. */
  expires_at?: string | null;
}

/** Values of the form of the settings of an account, as typed. */
export interface AccountSettingsFormValues {
  /** « Nom affiché dans Fanal ». */
  name: string;
  /** « Créneaux habituels », `HH:MM` on 24 hours, sorted, each once. */
  slots: string[];
  /** « Signature ajoutée à la fin des publications »; empty adds nothing. */
  signature: string;
  /** « Faire valider les publications des rédacteurs sur ce compte ». */
  requiresReview: boolean;
}

/** Field of the form of the settings of an account. */
export type AccountSettingsField = keyof AccountSettingsFormValues;

/** Rule that the signature of an account breaks, named as the API names it in a 422. */
export type SignatureIssue = 'string_too_long';
