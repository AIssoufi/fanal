import { composeStories } from '@storybook/react-vite';
import { render } from '@testing-library/react';
import axe from 'axe-core';
import type { ComponentType } from 'react';
import { describe, expect, it } from 'vitest';

/** A module of stories, as Storybook's composeStories expects it. */
type StoriesModule = Parameters<typeof composeStories>[0];

const storyModules = import.meta.glob<StoriesModule>('../**/*.stories.tsx', { eager: true });

/** Every story of the kit, named after its file and its export. */
const stories = Object.entries(storyModules).flatMap(([file, storiesModule]) =>
  Object.entries(composeStories(storiesModule)).map(([exportName, Story]) => ({
    id: `${file.replace(/^\.\.\//, '')} > ${exportName}`,
    // The glob types every module alike, so the story loses its own props: it renders with its
    // args, without any prop.
    Story: Story as ComponentType,
  })),
);

// Runs axe on each story in jsdom, as the Storybook a11y addon does in the browser. jsdom does
// not compute colors, so contrast is checked in Storybook and with Playwright, not here.
describe('stories accessibility', () => {
  it('finds the stories', () => {
    expect(stories.length).toBeGreaterThan(0);
  });

  it.each(stories)('$id has no axe violation', async ({ Story }) => {
    const { container } = render(<Story />);

    const results = await axe.run(container);

    expect(results.violations.map((violation) => `${violation.id}: ${violation.help}`)).toEqual([]);
  });
});
