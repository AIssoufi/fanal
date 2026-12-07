import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { StoryPreview } from './StoryPreview';

/** The code of the story, as the `Source` block of Storybook renders it. */
const SOURCE = <pre>{'<Button variant="primary">Programmer</Button>'}</pre>;

/**
 * Finds the region that a code button opens.
 *
 * @param toggle The button « Afficher le code » or « Masquer le code ».
 * @returns The region of the code.
 */
function regionOf(toggle: HTMLElement) {
  return document.getElementById(toggle.getAttribute('aria-controls') ?? '');
}

describe('StoryPreview', () => {
  it('shows the story and the theme, and hides the code at first', async () => {
    const { container } = render(
      <StoryPreview story={<button type="button">Programmer</button>} code={SOURCE} />,
    );

    expect(screen.getByRole('button', { name: 'Programmer' })).toBeInTheDocument();
    expect(screen.getByText('Thème clair')).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Afficher le code' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(regionOf(toggle)).not.toBeVisible();
    expect(screen.queryByRole('button', { name: 'Copier' })).toBeNull();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the code in its block with « Copier », then hides it again', async () => {
    const { container } = render(<StoryPreview story="Story" code={SOURCE} />);

    await userEvent.click(screen.getByRole('button', { name: 'Afficher le code' }));

    const toggle = screen.getByRole('button', { name: 'Masquer le code' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const region = regionOf(toggle);
    expect(region).toBeVisible();
    const code = screen.getByText('<Button variant="primary">Programmer</Button>', {
      ignore: 'script, style, [hidden] *',
    });
    expect(region).toContainElement(code);
    expect(screen.getByRole('button', { name: 'Copier' })).toBeVisible();
    expect(await findAxeViolations(container)).toEqual([]);

    await userEvent.click(toggle);

    expect(screen.getByRole('button', { name: 'Afficher le code' })).toBeInTheDocument();
    expect(region).not.toBeVisible();
    expect(screen.queryByRole('button', { name: 'Copier' })).toBeNull();
  });

  it('leaves the code button out without code', () => {
    render(<StoryPreview story="Story" code={null} />);

    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByText('Story')).toBeInTheDocument();
  });

  it('renders without props', () => {
    render(<StoryPreview />);

    expect(screen.getByText('Thème clair')).toBeInTheDocument();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
