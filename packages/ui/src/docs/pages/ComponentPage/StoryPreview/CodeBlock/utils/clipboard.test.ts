import { afterEach, describe, expect, it, vi } from 'vitest';

import { writeToClipboard } from './clipboard';

/**
 * Replaces the navigator by one whose clipboard writes with `writeText`.
 *
 * @param writeText The fake write of the clipboard, or nothing for a page without clipboard.
 */
function stubClipboard(writeText?: (text: string) => Promise<void>) {
  vi.stubGlobal('navigator', writeText === undefined ? {} : { clipboard: { writeText } });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('writeToClipboard', () => {
  it.each([
    ['a line', '<Button variant="primary">Programmer</Button>'],
    ['lines with their indent', "import { Button } from '@fanal/ui';\n\n  <Button />\n"],
    ['an empty text', ''],
  ])('writes %s as it is', async (_case, text) => {
    const writeText = vi.fn(() => Promise.resolve());
    stubClipboard(writeText);

    await expect(writeToClipboard(text)).resolves.toBe(true);

    expect(writeText).toHaveBeenCalledExactlyOnceWith(text);
  });

  it('copies nothing on a page without clipboard', async () => {
    stubClipboard();

    await expect(writeToClipboard('code')).resolves.toBe(false);
  });

  it('tells when the browser refuses the write', async () => {
    stubClipboard(() =>
      Promise.reject(new DOMException('Document is not focused.', 'NotAllowedError')),
    );

    await expect(writeToClipboard('code')).resolves.toBe(false);
  });
});
