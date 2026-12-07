/**
 * Writes a text to the clipboard of the system.
 *
 * @param text The text to copy, as it is.
 * @returns Whether the text is on the clipboard: false on a page without the clipboard API (one
 *   that is not secure), or when the browser refuses the write (no focus, no permission).
 */
export async function writeToClipboard(text: string): Promise<boolean> {
  // The DOM types promise a clipboard, but an insecure page has none.
  const { clipboard } = globalThis.navigator as Partial<Navigator>;
  if (clipboard === undefined) {
    return false;
  }
  try {
    await clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
