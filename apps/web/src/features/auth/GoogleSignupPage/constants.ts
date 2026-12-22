/**
 * Texts of the step of the sign-up with Google, from the decision of 9 December 2026 on issue #135
 * (the SignupGoogle mockup, copied from Signup); the fields and the box of the terms keep the texts
 * of Signup.
 */
export const GOOGLE_SIGNUP_TEXTS = {
  subtitle: 'Votre adresse Google n’a pas encore de compte Fanal. Il reste une étape.',
  changeAccount: 'Changer de compte',
  submitting: 'Création du compte…',
  expired: 'Votre connexion avec Google a expiré. Recommencez depuis la page de connexion.',
  /**
   * Decision of the designer on écart #143: an account took the address meanwhile (409). Signup
   * keeps its own text, since the address comes from Google and cannot be changed here.
   */
  emailTaken:
    'Un compte Fanal utilise déjà cette adresse. Connectez-vous avec Google pour l’ouvrir.',
  backToLogin: 'Retour à la connexion',
  hasOtherAccount: 'Vous avez déjà un compte avec une autre adresse\u00a0?',
  logIn: 'Se connecter',
} as const;
