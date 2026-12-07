import axe from 'axe-core';

/**
 * Runs axe on a rendered tree, as the test of the stories does, for the documentation pages,
 * which are not stories.
 *
 * @param element The root of the tree.
 * @returns The violations, each as its rule id and the HTML of its first node, for readable
 * failures; an empty list when the tree passes.
 */
export async function findAxeViolations(element: Element): Promise<string[]> {
  const results = await axe.run(element);
  return results.violations.map(
    (violation) => `${violation.id}: ${violation.nodes[0]?.html ?? ''}`,
  );
}
