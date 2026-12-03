import axe from 'axe-core';

/**
 * Runs axe on a rendered element, as the Storybook a11y addon does in the browser, and lists its
 * violations. jsdom does not compute colors, so contrast is checked in the browser, not here.
 *
 * @param container Element to check, such as the container of a render.
 * @returns One line per violation, "rule: help", empty when there is none.
 */
export async function findAxeViolations(container: Element): Promise<string[]> {
  const results = await axe.run(container);
  return results.violations.map((violation) => `${violation.id}: ${violation.help}`);
}
