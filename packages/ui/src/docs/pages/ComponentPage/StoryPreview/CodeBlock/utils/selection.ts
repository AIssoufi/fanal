/**
 * Selects the whole text of an element in place of what its page had selected, so that Ctrl+C or
 * Cmd+C copies it.
 *
 * @param element The element whose text to select; nothing happens without one.
 * @returns Whether the text is selected: false without element, or on a page that gives no
 *   selection.
 */
export function selectContents(element?: Element | null): boolean {
  if (element == null) {
    return false;
  }
  const selection = element.ownerDocument.getSelection();
  if (selection === null) {
    return false;
  }
  selection.selectAllChildren(element);
  return true;
}
