/**
 * Step of the password reset page, one of the four states of the ForgotPassword mockup: the
 * request of a link, "Vérifiez votre boîte mail", the new password of a link, and "Mot de passe
 * modifié".
 */
export type ForgotPasswordStep = 'request' | 'sent' | 'reset' | 'done';
