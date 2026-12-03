import { createTheme } from '@vanilla-extract/css';

import { themeValues } from '../generated/tokens';
import { vars } from './contract.css';

/** Class that gives the contract the values of the light theme, the default one. */
export const lightTheme = createTheme(vars, themeValues.light, 'light');

/** Class that gives the contract the values of the dark theme. */
export const darkTheme = createTheme(vars, themeValues.dark, 'dark');
