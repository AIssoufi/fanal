import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MediaResponse, PostResponse } from '../../../../api/types';
import { MOCK_POST_SEEDS } from '../../../../mocks/posts/constants';
import { toMockPost } from '../../../../mocks/posts/utils';
import { findAxeViolations } from '../../../../test/axe';
import { SubmittedPost } from './SubmittedPost';

/** "Nouvelles suspensions" of the Review mockup, on Facebook, LinkedIn and X. */
const SEED = MOCK_POST_SEEDS.find(({ status }) => status === 'pending_review');

/** The post as the API gives it. */
const POST: PostResponse | undefined =
  SEED && toMockPost({ seed: SEED, now: Date.parse('2026-12-03T08:00:00Z') });

/** An image of the post, described. */
const IMAGE: MediaResponse = {
  id: 'media-1',
  name: 'suspensions.jpg',
  kind: 'image',
  mime_type: 'image/jpeg',
  size: 1000,
  alt_text: 'Trois suspensions allumées',
  url: 'https://media.example/suspensions.jpg',
  created_at: '2026-12-01T09:00:00Z',
};

describe('SubmittedPost', () => {
  it('renders without props', () => {
    render(<SubmittedPost />);

    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('button', { name: 'Voir l’aperçu par réseau' })).toBeInTheDocument();
  });

  it('shows the networks, the text and its count on each network, as the mockup', async () => {
    const { container } = render(<SubmittedPost post={POST} />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'fFacebook',
      'inLinkedIn',
      'XX',
    ]);
    expect(screen.getByText(/^Nos nouvelles suspensions en verre soufflé/u)).toBeInTheDocument();
    const counters = [...container.querySelectorAll('strong')].map(
      (name) => name.parentElement?.textContent,
    );
    expect(counters.map((text) => text?.replace(/\s/gu, ' '))).toEqual([
      'Facebook228 / 63 206',
      'LinkedIn228 / 3 000',
      'X228 / 280',
    ]);
    expect(screen.queryByRole('img')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the first media, described', () => {
    const post = POST && {
      ...POST,
      media: [IMAGE, { ...IMAGE, id: 'media-2', alt_text: 'Autre' }],
    };
    render(<SubmittedPost post={post} />);

    expect(screen.getAllByRole('img')).toHaveLength(1);
    expect(screen.getByRole('img', { name: 'Trois suspensions allumées' })).toHaveAttribute(
      'src',
      IMAGE.url,
    );
  });

  it('leaves out a blank text and the counts of a post without account', () => {
    const post = POST && { ...POST, body: '  ', targets: [] };
    const { container } = render(<SubmittedPost post={post} />);

    expect(container.querySelector('p')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByText(/\//u)).toBeNull();
  });

  it('opens the preview', async () => {
    const onPreview = vi.fn();
    render(<SubmittedPost post={POST} onPreview={onPreview} />);

    await userEvent.click(screen.getByRole('button', { name: 'Voir l’aperçu par réseau' }));

    expect(onPreview).toHaveBeenCalledTimes(1);
  });
});
