/**
 * Reads the code that a source block renders: the text of its first `pre`, as Storybook shows it
 * and as its own copy button copies it.
 *
 * @param container The element that holds the rendered block.
 * @returns The code, or an empty string while the block renders no `pre` (loading, no story).
 */
export function readSourceText(container: ParentNode): string {
  return container.querySelector('pre')?.textContent ?? '';
}
