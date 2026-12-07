import packageJson from '../../../../package.json';
import { readStoryTitles } from './utils';

/** Default exports of the story files of the components, read when the page loads. */
const COMPONENT_STORY_MODULES = import.meta.glob<unknown>('../../../components/**/*.stories.tsx', {
  eager: true,
  import: 'default',
});

/** Version of `@fanal/ui`, from its package.json. */
export const KIT_VERSION: string = packageJson.version;

/** Titles of the story files of the components, such as `Composants/Actions/Button`. */
export const COMPONENT_STORY_TITLES = readStoryTitles(Object.values(COMPONENT_STORY_MODULES));

/**
 * Moment of the build of the Storybook, as an ISO 8601 text, which `env` of `.storybook/main.ts`
 * sets; undefined out of Storybook, as in the tests.
 */
export const BUILD_TIME: unknown = import.meta.env.STORYBOOK_BUILD_TIME;
