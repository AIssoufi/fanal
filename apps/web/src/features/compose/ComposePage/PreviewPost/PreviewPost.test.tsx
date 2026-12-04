import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import { PreviewPost } from './PreviewPost';

/** The LinkedIn page of Maison Lumen, as the mocks of `GET /accounts` answer it. */
const LINKEDIN = MOCK_ACCOUNTS.find(({ network }) => network === 'linkedin');

/** Height that jsdom gives the content of the text in the tests that cut it. */
let contentHeight = 0;

/** Lays the text out: jsdom computes no height, so the tests give the content its own. */
function layOutText(): void {
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get: () => contentHeight,
  });
}

afterEach(() => {
  contentHeight = 0;
  Reflect.deleteProperty(HTMLElement.prototype, 'scrollHeight');
});

describe('PreviewPost', () => {
  it('renders nothing without props', () => {
    const { container } = render(<PreviewPost />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without an account or a network', () => {
    const { container, rerender } = render(<PreviewPost network="linkedin" />);
    expect(container).toBeEmptyDOMElement();

    rerender(<PreviewPost account={LINKEDIN} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('shows the post as the network could show it', async () => {
    render(<PreviewPost body="Bonjour" account={LINKEDIN} network="linkedin" />);

    const post = screen.getByRole('article');
    expect(post).toHaveTextContent('ML');
    expect(screen.getByText('Maison Lumen')).toBeInTheDocument();
    expect(screen.getByText('Page entreprise · brouillon')).toBeInTheDocument();
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
    expect(screen.getByText('Commenter')).toBeInTheDocument();
    expect(await findAxeViolations(post)).toEqual([]);
  });

  it('tells a text too long for the network, unless asked not to', () => {
    const { rerender } = render(
      <PreviewPost body={'a'.repeat(292)} account={LINKEDIN} network="x" />,
    );
    expect(
      screen.getByText('Ce texte dépasse de 12 caractères la limite de X.'),
    ).toBeInTheDocument();

    rerender(
      <PreviewPost body={'a'.repeat(292)} account={LINKEDIN} network="x" showsOverLimit={false} />,
    );
    expect(screen.queryByText(/dépasse/u)).toBeNull();
  });

  it('cuts the text after its lines, then says "… voir plus"', () => {
    layOutText();
    contentHeight = 200;

    render(<PreviewPost body="Un long texte" account={LINKEDIN} network="linkedin" maxLines={3} />);

    expect(screen.getByText('Un long texte').style.maxHeight).toMatch(/^calc\(3 \* var\(/u);
    expect(screen.getByText('… voir plus')).toHaveAttribute('aria-hidden', 'true');
  });

  it('says nothing more for a text that fits its lines', () => {
    layOutText();

    render(<PreviewPost body="Court" account={LINKEDIN} network="linkedin" maxLines={3} />);

    expect(screen.queryByText('… voir plus')).toBeNull();
  });

  it('shows the whole text without a positive number of lines', () => {
    layOutText();
    contentHeight = 200;

    const { rerender } = render(<PreviewPost body="Texte" account={LINKEDIN} network="linkedin" />);
    expect(screen.getByText('Texte').style.maxHeight).toBe('');

    rerender(<PreviewPost body="Texte" account={LINKEDIN} network="linkedin" maxLines={0} />);
    expect(screen.getByText('Texte').style.maxHeight).toBe('');
    expect(screen.queryByText('… voir plus')).toBeNull();

    rerender(<PreviewPost body="Texte" account={LINKEDIN} network="linkedin" maxLines={-2} />);
    expect(screen.queryByText('… voir plus')).toBeNull();
  });
});
