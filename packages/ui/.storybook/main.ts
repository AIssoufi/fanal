import { defineMain } from '@storybook/react-vite/node';

/** Storybook of the UI kit. It reuses vite.config.ts, so vanilla-extract styles compile. */
export default defineMain({
  framework: '@storybook/react-vite',
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-themes'],
});
