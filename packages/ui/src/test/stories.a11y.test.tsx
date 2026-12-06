import { composeStories } from '@storybook/react-vite';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';

import preview from '../../.storybook/preview';
import {
  THEME_CLASS_NAMES,
  THEME_GLOBAL,
  THEME_TOOLBAR_ITEMS,
} from '../../.storybook/previewConstants';

/** A module of stories, as Storybook's composeStories expects it. */
type StoriesModule = Parameters<typeof composeStories>[0];

const storyModules = import.meta.glob<StoriesModule>('../**/*.stories.tsx', { eager: true });

/** Every story of the kit in each theme of the toolbar, named after its file, export and theme. */
const stories = THEME_TOOLBAR_ITEMS.flatMap(({ value: theme, title }) =>
  Object.entries(storyModules).flatMap(([file, storiesModule]) =>
    Object.entries(
      // The settings of preview.tsx, its theme decorator included, with the theme of this pass.
      composeStories(storiesModule, {
        ...preview,
        initialGlobals: { ...preview.initialGlobals, [THEME_GLOBAL]: theme },
      }),
    ).map(([exportName, Story]) => ({
      id: `${title}: ${file.replace(/^\.\.\//, '')} > ${exportName}`,
      themeClass: THEME_CLASS_NAMES[theme],
      // The glob types every module alike, so the story loses its own props: it renders with its
      // args, without any prop.
      Story: Story as ComponentType,
    })),
  ),
);

// Runs axe on each story in jsdom, in each theme, as the Storybook a11y addon does in the
// browser. jsdom does not compute colors, so contrast is checked in Storybook and with
// Playwright, not here.
describe('stories accessibility', () => {
  it('finds the stories in each theme', () => {
    expect(stories.length).toBeGreaterThan(0);
    expect(stories.length % THEME_TOOLBAR_ITEMS.length).toBe(0);
  });

  it.each(stories)('$id has no axe violation', async ({ Story, themeClass }) => {
    const { container } = render(<Story />);

    expect(document.documentElement).toHaveClass(themeClass);
    const results = await axe.run(container);

    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });
});
