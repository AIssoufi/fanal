/** Texts of the page around the card, from the Signup and ForgotPassword mockups. */
export const AUTH_CARD_TEXTS = {
  brandLabel: 'Fanal, retour à la connexion',
} as const;

/**
 * Widest the card grows, by width: 480 px for the sign-up of the Signup mockup, 440 px for the
 * steps of the ForgotPassword mockup.
 */
export const AUTH_CARD_MAX_WIDTHS = {
  wide: '480px',
  narrow: '440px',
} as const;

/** Widths of the card, the keys of {@link AUTH_CARD_MAX_WIDTHS}. */
export const AUTH_CARD_WIDTHS = ['wide', 'narrow'] as const;

/** Width of the card when none, or an unknown one, is given. */
export const DEFAULT_AUTH_CARD_WIDTH = 'wide';
