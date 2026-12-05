import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { LegalContents } from './LegalContents';

describe('LegalContents', () => {
  it('links to each section, under « Sur cette page »', async () => {
    const { container } = render(
      <LegalContents
        sections={[
          { id: 'editeur', title: 'Éditeur', blocks: [] },
          { id: 'marques', title: 'Marques', blocks: [] },
        ]}
      />,
    );

    expect(screen.getByRole('navigation', { name: 'Sur cette page' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Éditeur' })).toHaveAttribute('href', '#editeur');
    expect(screen.getByRole('link', { name: 'Marques' })).toHaveAttribute('href', '#marques');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('lists nothing without sections', () => {
    render(<LegalContents />);

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
  });
});
