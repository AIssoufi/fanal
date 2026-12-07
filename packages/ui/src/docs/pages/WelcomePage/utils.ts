import type { ComponentGroup } from '../../utils/componentGroups';
import { COMPONENT_UNITS, FRENCH_PLURAL_FROM, UPDATE_TIME_ZONE } from './constants';

/** Date of the foot of the page, written in full in French: « 6 décembre 2026 ». */
const UPDATE_DATE_FORMAT = new Intl.DateTimeFormat('fr-FR', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: UPDATE_TIME_ZONE,
});

/**
 * Writes the date of the last build of the Storybook as the foot of the Accueil page does.
 *
 * @param value Moment of the build, as an ISO 8601 text.
 * @returns The date, such as `6 décembre 2026`, or undefined for a missing or invalid value.
 * @example
 * formatUpdateDate('2026-12-06T10:00:00Z'); // '6 décembre 2026'
 */
export function formatUpdateDate(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim() === '') {
    return undefined;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : UPDATE_DATE_FORMAT.format(date);
}

/**
 * Reads the titles of the story files, as their modules export them.
 *
 * @param modules Default exports of the story files, whatever their shape.
 * @returns The titles that are texts.
 */
export function readStoryTitles(modules: readonly unknown[]): string[] {
  return modules.flatMap((module) => {
    const title: unknown =
      typeof module === 'object' && module !== null ? Reflect.get(module, 'title') : undefined;
    return typeof title === 'string' ? [title] : [];
  });
}

/**
 * Counts the components of the groups.
 *
 * @param groups The groups of components of the sidebar.
 * @returns The number of components, zero without groups.
 */
export function countComponents(groups: readonly ComponentGroup[]): number {
  return groups.reduce((count, group) => count + group.components.length, 0);
}

/**
 * Writes a number of components as the Accueil page does, in the singular below two.
 *
 * @param count The number of components.
 * @returns The text, such as `19 composants`; an invalid or negative count counts as zero.
 * @example
 * formatComponentCount(1); // '1 composant'
 */
export function formatComponentCount(count: number): string {
  const isValidCount = Number.isFinite(count) && count > 0;
  const safeCount = isValidCount ? Math.floor(count) : 0;
  const unit = safeCount < FRENCH_PLURAL_FROM ? COMPONENT_UNITS.singular : COMPONENT_UNITS.plural;
  return `${String(safeCount)} ${unit}`;
}
