import { screen } from '@testing-library/react';

/** Parameters of {@link getSectionByHeading}. */
export interface GetSectionByHeadingParams {
  /** Name of the heading, such as "Aujourd’hui". */
  name: string;
  /** Level of the heading; 2, as a Card under the page title, by default. */
  level?: number;
}

/**
 * Finds the section that a heading titles, as a Card renders it, to read inside it.
 *
 * @param params The name and the level of the heading.
 * @returns The section.
 * @throws {Error} When the heading is not in a section.
 */
export function getSectionByHeading({ name, level = 2 }: GetSectionByHeadingParams): HTMLElement {
  const section = screen.getByRole('heading', { level, name }).closest('section');
  if (!section) {
    throw new Error(`The heading "${name}" is not in a section.`);
  }
  return section;
}
