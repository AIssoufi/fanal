import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { FamilyCard } from './FamilyCard';

/**
 * Renders a card in a list, as the page does.
 *
 * @param card The card.
 * @returns The rendering.
 */
function renderInList(card: ReactNode) {
  return render(<ul>{card}</ul>);
}

describe('FamilyCard', () => {
  it('shows the family as the SbTypography mockup', () => {
    renderInList(
      <FamilyCard
        id="display"
        stack={'"Space Grotesk", system-ui, sans-serif'}
        weights={[600, 700]}
      />,
    );

    expect(screen.getByRole('listitem')).toHaveTextContent(
      'Aa Bb 123Space GroteskTitres, chiffres clés, nom du produit. ' +
        'Graisses 600 et 700.vars.font.display',
    );
    expect(screen.getByText('Aa Bb 123')).toHaveStyle({
      fontFamily: '"Space Grotesk", system-ui, sans-serif',
    });
  });

  it('writes a single weight in the singular', () => {
    renderInList(<FamilyCard id="sans" stack="Inter, sans-serif" weights={[400]} />);

    expect(screen.getByText('Texte, libellés, boutons, champs. Graisse 400.')).toBeInTheDocument();
  });

  it('leaves the usage of an unknown family and missing weights out', () => {
    renderInList(<FamilyCard id="mono" stack="Menlo" />);

    expect(screen.queryByRole('paragraph')).toBeNull();
    expect(screen.getByText('vars.font.mono')).toBeInTheDocument();
  });

  it('renders nothing without an id', () => {
    const { container } = render(<FamilyCard />);

    expect(container).toBeEmptyDOMElement();
  });
});
