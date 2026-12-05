import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import {
  belowDesktopOnly,
  desktopOnly,
  hiddenOnPhone,
  phoneOnly,
  visuallyHiddenBelowDesktop,
  visuallyHiddenOnPhone,
} from '../../styles/visibility.css';
import { ResponsiveText } from './ResponsiveText';
import type { ResponsiveTextBreakpoint } from './types';

/**
 * Reads what a text renders: each span with its class, and « hidden » when screen readers skip
 * it, or the bare text.
 *
 * @param container The element the text renders in.
 * @returns One « class: text » per span, or the text alone.
 */
function readParts(container: HTMLElement): string[] {
  const spans = Array.from(container.querySelectorAll('span'));
  if (spans.length === 0) {
    return [container.textContent];
  }
  return spans.map((span) => {
    const hidden = span.getAttribute('aria-hidden') === 'true' ? ' hidden' : '';
    return `${span.className}${hidden}: ${span.textContent}`;
  });
}

describe('ResponsiveText', () => {
  it('shows the compact text below a desktop, and gives the wide one to screen readers', () => {
    const { container } = render(
      <ResponsiveText wide="Programmées en décembre" compact="Programmées" />,
    );

    expect(readParts(container)).toEqual([
      `${visuallyHiddenBelowDesktop}: Programmées en décembre`,
      `${belowDesktopOnly} hidden: Programmées`,
    ]);
  });

  it('shows the compact text on a phone only, from a tablet', () => {
    const { container } = render(
      <ResponsiveText wide="Jeudi 3 décembre 2026" compact="Jeudi 3 décembre" from="tablet" />,
    );

    expect(readParts(container)).toEqual([
      `${visuallyHiddenOnPhone}: Jeudi 3 décembre 2026`,
      `${phoneOnly} hidden: Jeudi 3 décembre`,
    ]);
  });

  it.each([
    ['a missing compact text', { wide: 'Brouillons' }],
    ['the same text', { wide: 'Brouillons', compact: 'Brouillons' }],
  ])('writes the wide text alone with %s', (_case, props) => {
    const { container } = render(<ResponsiveText {...props} />);

    expect(readParts(container)).toEqual(['Brouillons']);
  });

  it.each([
    ['desktop', belowDesktopOnly],
    ['tablet', phoneOnly],
  ] as const)(
    'shows a compact text alone on the narrow screens, read there, from a %s',
    (from, className) => {
      const { container } = render(<ResponsiveText wide="" compact="en décembre" from={from} />);

      expect(readParts(container)).toEqual([`${className}: en décembre`]);
    },
  );

  it.each([
    ['desktop', desktopOnly],
    ['tablet', hiddenOnPhone],
  ] as const)('shows a wide text alone on the wide screens, from a %s', (from, className) => {
    const { container } = render(
      <ResponsiveText wide="dont 2 aujourd’hui" compact="" from={from} />,
    );

    expect(readParts(container)).toEqual([`${className}: dont 2 aujourd’hui`]);
  });

  it('renders nothing without props', () => {
    const { container } = render(<ResponsiveText />);

    expect(container).toBeEmptyDOMElement();
  });

  it('takes an unknown breakpoint for the desktop one', () => {
    const { container } = render(
      <ResponsiveText
        wide="Comptes connectés"
        compact="Comptes"
        from={'wide' as ResponsiveTextBreakpoint}
      />,
    );

    expect(readParts(container)).toEqual([
      `${visuallyHiddenBelowDesktop}: Comptes connectés`,
      `${belowDesktopOnly} hidden: Comptes`,
    ]);
  });
});
