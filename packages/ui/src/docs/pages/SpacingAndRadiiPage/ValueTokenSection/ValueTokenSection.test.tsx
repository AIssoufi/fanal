import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { ValueTokenSection } from './ValueTokenSection';

/** Two margins of tokens.json. */
const SPACING = [
  { name: 'space-1', value: '4px', usage: 'Écart entre pastilles réseau.' },
  { name: 'space-4', value: '16px', usage: 'Marge interne de l’éditeur.' },
];

describe('ValueTokenSection', () => {
  it('shows each margin with its name, its value, a bar as long and its usage', async () => {
    const { container } = render(
      <main>
        <h1>Espacements et rayons</h1>
        <ValueTokenSection title="Espacements" tokens={SPACING} group="space" />
      </main>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Espacements' })).toBeInTheDocument();
    const [, firstRow] = screen.getAllByRole('row');
    expect(firstRow).toHaveTextContent('space-1vars.space[1] · 4pxÉcart entre pastilles réseau.');
    expect(firstRow?.querySelector('[aria-hidden="true"]')).toHaveStyle({ width: '4px' });
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows a radius as a square with its corner', () => {
    render(
      <ValueTokenSection
        tokens={[{ name: 'radius-2xl', value: '18px', usage: 'Fenêtres.' }]}
        group="radius"
        sample="corner"
      />,
    );

    expect(screen.getByText("vars.radius['2xl'] · 18px")).toBeInTheDocument();
    expect(document.querySelector('[aria-hidden="true"]')).toHaveStyle({ borderRadius: '18px' });
    expect(screen.queryByRole('heading')).toBeNull();
  });

  it('renders nothing without tokens', () => {
    const { container } = render(<ValueTokenSection />);

    expect(container).toBeEmptyDOMElement();
  });
});
