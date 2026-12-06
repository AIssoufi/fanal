/** Where the top bar leads, and how its logo and its button name the way. */
export interface LegalBarWay {
  /** Page that the logo and the button open. */
  to: '/connexion' | '/';
  /** Name of the link of the logo. */
  brandLabel: string;
  /** Label of the button. */
  button: string;
}
