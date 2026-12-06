/** An order of `options.storySort`: names, each followed by the order of its children. */
export type StoryOrder = readonly (string | StoryOrder)[];

/** Parameters of {@link isTitleInStoryOrder}. */
export interface IsTitleInStoryOrderParams {
  /** Title of the stories of a file, such as `Composants/Actions/Button`. */
  title: string | null | undefined;
  /** Order of the sidebar. */
  order: StoryOrder;
}

/** Between the groups of a title of stories. */
const TITLE_SEPARATOR = '/';

/**
 * Tells whether the order of the sidebar names every group of a title, each under its parent: a
 * title that it misses would fall at the end of its group, out of the order of the design.
 *
 * @param params The title and the order.
 * @returns Whether the order holds the title.
 * @example
 * isTitleInStoryOrder({ title: 'Composants/Actions/Button', order: STORY_ORDER }); // true
 */
export function isTitleInStoryOrder({ title, order }: IsTitleInStoryOrderParams): boolean {
  const groups = (title ?? '').split(TITLE_SEPARATOR).map((group) => group.trim());
  const hasEmptyGroup = groups.some((group) => group === '');
  if (hasEmptyGroup) {
    return false;
  }

  let level: StoryOrder = order;
  for (const [depth, group] of groups.entries()) {
    const index = level.indexOf(group);
    if (index === -1) {
      return false;
    }
    const isLastGroup = depth === groups.length - 1;
    if (isLastGroup) {
      return true;
    }
    const children = level[index + 1];
    if (!Array.isArray(children)) {
      return false;
    }
    level = children;
  }
  return false;
}
