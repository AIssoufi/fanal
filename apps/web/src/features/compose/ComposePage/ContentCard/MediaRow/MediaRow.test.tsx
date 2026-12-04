import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import type { MediaResponse } from '../../../../../api/types';
import { findAxeViolations } from '../../../../../test/axe';
import { MediaRow } from './MediaRow';

/**
 * Gives a media of the tests.
 *
 * @param changes Values that differ from a photo.
 * @returns The media.
 */
function buildMedia(changes: Partial<MediaResponse> = {}): MediaResponse {
  return {
    id: 'lamp',
    name: 'Suspension Opaline',
    kind: 'image',
    mime_type: 'image/jpeg',
    size: 1024,
    alt_text: null,
    url: 'https://example.test/lamp.jpg',
    created_at: '2026-12-02T09:00:00Z',
    ...changes,
  };
}

/** Photo and video of a post, in its order. */
const MEDIA = [buildMedia(), buildMedia({ id: 'video', name: 'Soufflage', kind: 'video' })];

describe('MediaRow', () => {
  it('renders nothing without media nor a way to add one', () => {
    const { container } = render(<MediaRow />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the media of the post in their order, named by their names', async () => {
    const { container } = render(<MediaRow media={MEDIA} />);

    expect(screen.getAllByRole('img').map((element) => element.getAttribute('aria-label'))).toEqual(
      ['Suspension Opaline', 'Soufflage'],
    );
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('button')).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('offers "Ajouter un média", which opens the dialog', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn();
    render(<MediaRow canAdd onAdd={onAdd} />);

    const add = screen.getByRole('button', { name: 'Ajouter un média' });
    expect(add).toHaveAttribute('aria-haspopup', 'dialog');
    expect(screen.queryByRole('list')).toBeNull();
    await user.click(add);
    expect(onAdd).toHaveBeenCalledOnce();
  });
});
