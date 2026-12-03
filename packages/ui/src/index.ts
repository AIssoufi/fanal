/**
 * Entry point of `@fanal/ui`: the React components of the design system, documented in
 * Storybook. The global styles are a separate entry point, `@fanal/ui/global.css`, imported
 * once by each app after `@fanal/tokens/fonts`.
 */
export { Icon, type IconProps } from './components/Icon/Icon';
export type { IconName } from './components/Icon/types';
export { ICON_NAMES } from './components/Icon/utils';
export { LogoMark, type LogoMarkProps } from './components/LogoMark/LogoMark';
export type { LogoMarkTone } from './components/LogoMark/utils';
