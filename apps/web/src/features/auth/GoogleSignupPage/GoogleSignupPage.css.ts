import { style } from '@vanilla-extract/css';

import { title as signupTitle } from '../SignupPage/SignupPage.css';

/**
 * Styles of the step of the sign-up with Google: those of the Signup page, which the decision of
 * #135 copies (title, subtitle, last line of the card).
 */
export { heading, subtitle, switchAccount } from '../SignupPage/SignupPage.css';

/**
 * Title of the page, that of Signup; it takes the focus without a ring once « Réessayer » is gone,
 * as the titles of the other steps.
 */
export const title = style([
  signupTitle,
  {
    selectors: {
      '&:focus': { outline: 'none' },
    },
  },
]);

/**
 * « Se connecter », kept whole: the question before it is longer than on Signup, and would
 * otherwise leave « Se » alone at the end of its line.
 */
export const logIn = style({
  whiteSpace: 'nowrap',
});
