import { describe, expect, it } from 'vitest';

import { readSourceText } from './sourceText';

/**
 * Builds a container with some HTML, as a rendered block.
 *
 * @param html The inner HTML of the container.
 * @returns The container.
 */
function containerOf(html: string) {
  const container = document.createElement('div');
  container.innerHTML = html;
  return container;
}

describe('readSourceText', () => {
  it('reads the highlighted code of the pre, its tokens joined, without the buttons around it', () => {
    const container = containerOf(
      '<div><pre><code><span>&lt;Button</span> <span>variant</span>="primary" /&gt;</code></pre>' +
        '<button>Copy</button></div>',
    );

    expect(readSourceText(container)).toBe('<Button variant="primary" />');
  });

  it('keeps the lines and the indent of the code', () => {
    const code = "import { Button } from '@fanal/ui';\n\nconst Primary = () => (\n  <Button />\n);";
    const pre = document.createElement('pre');
    pre.textContent = code;
    const container = document.createElement('div');
    container.append(pre);

    expect(readSourceText(container)).toBe(code);
  });

  it('reads the first pre only', () => {
    expect(readSourceText(containerOf('<pre>first</pre><pre>second</pre>'))).toBe('first');
  });

  it.each([
    ['an empty container', ''],
    ['a placeholder without pre', '<div class="skeleton"></div><p>Oh no!</p>'],
    ['an empty pre', '<pre></pre>'],
  ])('reads nothing from %s', (_case, html) => {
    expect(readSourceText(containerOf(html))).toBe('');
  });
});
