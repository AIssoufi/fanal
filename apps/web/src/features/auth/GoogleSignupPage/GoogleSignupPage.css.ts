import { style } from '@vanilla-extract/css';

/**
 * Styles of the step of the sign-up with Google: those of the Signup page, which the decision of
 * #135 copies (title, subtitle, last line of the card).
 */
export { heading, subtitle, switchAccount, title } from '../SignupPage/SignupPage.css';

/**
 * « Se connecter », kept whole: the question before it is longer than on Signup, and would
 * otherwise leave « Se » alone at the end of its line.
 */
export const logIn = style({
  whiteSpace: 'nowrap',
});
