import { act, render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { CodeBlock } from './CodeBlock';
import { COPIED_DURATION_MS } from './constants';

/** Code of the Primary story of Button, as Storybook shows it. */
const CODE = `import { Button } from '@fanal/ui';

const Primary = () => <Button variant="primary">Programmer</Button>;`;

/** The block of Storybook: its highlighted code and its English copy button. */
const STORYBOOK_SOURCE = (
  <div className="docblock-source">
    <pre>
      <code>{CODE}</code>
    </pre>
    <button type="button">Copy</button>
  </div>
);

/** Queries that skip what the page hides, such as the block of Storybook. */
const VISIBLE_ONLY = { ignore: 'script, style, [hidden] *' };

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('CodeBlock', () => {
  it('shows the code of the source in its own block, with « Copier » and no English', async () => {
    const { container } = render(<CodeBlock source={STORYBOOK_SOURCE} />);

    expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['Copier']);
    expect(screen.getByText(/const Primary/, VISIBLE_ONLY).tagName).toBe('PRE');
    expect(screen.getByText(/const Primary/, VISIBLE_ONLY)).toHaveTextContent(CODE, {
      normalizeWhitespace: false,
    });
    expect(screen.queryByText('Copy', VISIBLE_ONLY)).toBeNull();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('copies the code as it is, then says « Copié », out loud too', async () => {
    const user = userEvent.setup();
    render(<CodeBlock source={STORYBOOK_SOURCE} />);

    await user.click(screen.getByRole('button', { name: 'Copier' }));

    await expect(navigator.clipboard.readText()).resolves.toBe(CODE);
    expect(screen.getByRole('button', { name: 'Copié' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Copié');
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });

  it('says « Copier » again after two seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime.bind(vi) });
    render(<CodeBlock source={STORYBOOK_SOURCE} />);
    await user.click(screen.getByRole('button', { name: 'Copier' }));

    act(() => {
      vi.advanceTimersByTime(COPIED_DURATION_MS);
    });

    expect(screen.getByRole('button', { name: 'Copier' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('stays on « Copier » when the browser refuses the copy', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(
      new DOMException('Write permission denied.', 'NotAllowedError'),
    );
    render(<CodeBlock source={STORYBOOK_SOURCE} />);

    await user.click(screen.getByRole('button', { name: 'Copier' }));

    expect(screen.getByRole('button', { name: 'Copier' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('waits for the code of a source that loads', async () => {
    const { rerender } = render(<CodeBlock source={<div className="skeleton" />} />);
    expect(screen.queryByRole('button')).toBeNull();

    rerender(<CodeBlock source={STORYBOOK_SOURCE} />);

    expect(await screen.findByRole('button', { name: 'Copier' })).toBeInTheDocument();
    expect(screen.getByText(/const Primary/, VISIBLE_ONLY)).toBeVisible();
  });

  it.each([
    ['without props', undefined],
    ['for a source without text', <pre key="blank">{'  \n '}</pre>],
  ])('shows nothing %s', (_case, source) => {
    render(<CodeBlock source={source} />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
});
