import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { MediaResponse } from '../../../../api/types';
import { MOCK_ACCOUNTS } from '../../../../mocks/accounts/constants';
import { findAxeViolations } from '../../../../test/axe';
import { PREVIEW_LINES_PROPERTY } from './constants';
import { PreviewPost } from './PreviewPost';
import { clampedText, mediaRecipe } from './PreviewPost.css';

/** The LinkedIn page of Maison Lumen, as the mocks of `GET /accounts` answer it. */
const LINKEDIN = MOCK_ACCOUNTS.find(({ network }) => network === 'linkedin');

/** Photo, described, then video of a post. */
const MEDIA: MediaResponse[] = [
  {
    id: 'lamp',
    name: 'Suspension Opaline',
    kind: 'image',
    mime_type: 'image/jpeg',
    size: 1024,
    alt_text: 'Lampe ambrée allumée',
    url: 'https://example.test/lamp.jpg',
    created_at: '2026-12-02T09:00:00Z',
  },
  {
    id: 'video',
    name: 'Soufflage',
    kind: 'video',
    mime_type: 'video/mp4',
    size: 2048,
    alt_text: null,
    url: 'https://example.test/video.mp4',
    created_at: '2026-11-24T09:00:00Z',
  },
];

/** Checks that the text « Texte » shows whole: not cut, without « … voir plus ». */
function expectWholeText() {
  const text = screen.getByText('Texte');
  expect(text).not.toHaveClass(clampedText);
  expect(text.style.getPropertyValue(PREVIEW_LINES_PROPERTY)).toBe('');
  expect(screen.queryByText('… voir plus')).toBeNull();
}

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

  it('ends the text with the signature of the account, which the limit counts', () => {
    const facebook = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');
    const signature = 'Maison Lumen, atelier de luminaires · #maisonlumen';
    const body = 'a'.repeat(280 - 2 - Array.from(signature).length + 3);

    render(<PreviewPost body={body} account={facebook} network="x" />);

    expect(screen.getByText((content) => content.startsWith('aaa')).textContent).toBe(
      `${body}\n\n${signature}`,
    );
    expect(
      screen.getByText('Ce texte dépasse de 3 caractères la limite de X.'),
    ).toBeInTheDocument();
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

    const text = screen.getByText('Un long texte');
    expect(text).toHaveClass(clampedText);
    expect(text.style.getPropertyValue(PREVIEW_LINES_PROPERTY)).toBe('3');
    expect(screen.getByText('… voir plus')).toHaveAttribute('aria-hidden', 'true');
  });

  it('says nothing more for a text that fits its lines', () => {
    layOutText();

    render(<PreviewPost body="Court" account={LINKEDIN} network="linkedin" maxLines={3} />);

    expect(screen.queryByText('… voir plus')).toBeNull();
  });

  it('shows the first media under the text, with its description', async () => {
    const { container } = render(
      <PreviewPost body="Texte" account={LINKEDIN} network="linkedin" media={MEDIA} />,
    );

    const image = screen.getByRole('img', { name: 'Lampe ambrée allumée' });
    expect(image).toHaveClass(mediaRecipe({ size: 'editor' }));
    expect(container.querySelector('video')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('sizes the media for where it shows, the editor for an unknown place', () => {
    const { container, rerender } = render(
      <PreviewPost account={LINKEDIN} network="linkedin" media={MEDIA} mediaSize="mobile" />,
    );
    expect(container.querySelector('img')).toHaveClass(mediaRecipe({ size: 'mobile' }));

    rerender(
      // @ts-expect-error: a place that the code does not know, as from an old caller.
      <PreviewPost account={LINKEDIN} network="linkedin" media={MEDIA} mediaSize="tablet" />,
    );
    expect(container.querySelector('img')).toHaveClass(mediaRecipe({ size: 'editor' }));
  });

  it('shows a video first, and an image without description as decoration', () => {
    const [lamp, video] = MEDIA;
    const { container, rerender } = render(
      <PreviewPost account={LINKEDIN} network="linkedin" media={video ? [video] : []} />,
    );
    expect(container.querySelector('video')).toHaveAttribute('src', video?.url);

    rerender(
      <PreviewPost
        account={LINKEDIN}
        network="linkedin"
        media={lamp ? [{ ...lamp, alt_text: null }] : []}
      />,
    );
    expect(container.querySelector('img')).toHaveAttribute('alt', '');
  });

  it('shows no media without one', () => {
    const { container } = render(<PreviewPost account={LINKEDIN} network="linkedin" media={[]} />);

    expect(container.querySelector('img, video')).toBeNull();
  });

  it('shows the whole text without a positive number of lines', () => {
    layOutText();
    contentHeight = 200;

    const { rerender } = render(<PreviewPost body="Texte" account={LINKEDIN} network="linkedin" />);
    expectWholeText();

    rerender(<PreviewPost body="Texte" account={LINKEDIN} network="linkedin" maxLines={0} />);
    expectWholeText();

    rerender(<PreviewPost body="Texte" account={LINKEDIN} network="linkedin" maxLines={-2} />);
    expectWholeText();

    rerender(<PreviewPost body="Texte" account={LINKEDIN} network="linkedin" maxLines={1.5} />);
    expectWholeText();

    rerender(
      <PreviewPost body="Texte" account={LINKEDIN} network="linkedin" maxLines={Number.NaN} />,
    );
    expectWholeText();
  });
});
