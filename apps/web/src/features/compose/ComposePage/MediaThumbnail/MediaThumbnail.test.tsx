import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MediaThumbnail } from './MediaThumbnail';
import * as styles from './MediaThumbnail.css';

/** Address of the file of the tests. */
const URL = 'https://example.test/lamp.jpg';

describe('MediaThumbnail', () => {
  it('renders nothing without a media', () => {
    const { container } = render(<MediaThumbnail />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows an image, decorative by default', () => {
    const { container } = render(<MediaThumbnail media={{ kind: 'image', url: URL }} />);
    const image = container.querySelector('img');

    expect(image).toHaveAttribute('src', URL);
    expect(image).toHaveAttribute('alt', '');
    expect(image).toHaveClass(styles.thumbnail);
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('gives an image its text and its class', () => {
    render(
      <MediaThumbnail media={{ kind: 'image', url: URL }} alt="Lampe ambrée" className="tile" />,
    );

    const image = screen.getByRole('img', { name: 'Lampe ambrée' });
    expect(image).toHaveClass(styles.thumbnail, 'tile');
  });

  it('shows the first frame of a video, hidden from screen readers and the keyboard', () => {
    const { container } = render(
      <MediaThumbnail media={{ kind: 'video', url: URL }} alt="Ignoré" className="tile" />,
    );
    const video = container.querySelector('video');

    expect(video).toHaveAttribute('src', URL);
    expect(video).toHaveAttribute('aria-hidden', 'true');
    expect(video).toHaveAttribute('tabindex', '-1');
    expect(video).not.toHaveAttribute('controls');
    expect(video).toHaveClass(styles.thumbnail, 'tile');
    expect(container.querySelector('img')).toBeNull();
  });
});
