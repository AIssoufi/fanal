import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { StoryPreview } from './StoryPreview';

describe('StoryPreview', () => {
  it('shows the story and the theme, and hides the code at first', async () => {
    const { container } = render(
      <StoryPreview story={<button type="button">Programmer</button>} code={<pre>code</pre>} />,
    );

    expect(screen.getByRole('button', { name: 'Programmer' })).toBeInTheDocument();
    expect(screen.getByText('Thème clair')).toBeInTheDocument();
    const toggle = screen.getByRole('button', { name: 'Afficher le code' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('code').parentElement).not.toBeVisible();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the code, then hides it again', async () => {
    render(<StoryPreview story="Story" code={<pre>code</pre>} />);

    await userEvent.click(screen.getByRole('button', { name: 'Afficher le code' }));

    const toggle = screen.getByRole('button', { name: 'Masquer le code' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const code = screen.getByText('code').parentElement;
    expect(code).toBeVisible();
    expect(toggle).toHaveAttribute('aria-controls', code?.id);

    await userEvent.click(toggle);

    expect(screen.getByRole('button', { name: 'Afficher le code' })).toBeInTheDocument();
    expect(code).not.toBeVisible();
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
