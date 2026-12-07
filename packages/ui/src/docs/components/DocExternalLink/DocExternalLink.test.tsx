import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { DocExternalLink } from './DocExternalLink';

describe('DocExternalLink', () => {
  it('opens its address in a new tab, with the external link drawing', async () => {
    const { container } = render(
      <DocExternalLink href="https://github.com/AIssoufi/fanal">Dépôt GitHub</DocExternalLink>,
    );

    const link = screen.getByRole('link', { name: 'Dépôt GitHub' });
    expect(link).toHaveAttribute('href', 'https://github.com/AIssoufi/fanal');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(link.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows the text alone without an address', () => {
    render(<DocExternalLink>Code source</DocExternalLink>);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByText('Code source')).toBeInTheDocument();
  });

  it('renders without props', () => {
    const { container } = render(<DocExternalLink />);

    expect(container.querySelector('a')).toBeNull();
  });
});
