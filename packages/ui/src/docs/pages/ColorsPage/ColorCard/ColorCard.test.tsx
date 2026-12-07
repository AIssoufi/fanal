import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { ThemedToken } from '../../../tokenSource';
import { ColorCard } from './ColorCard';

/** Themes of tokens.json. */
const THEMES = [
  { id: 'light', name: 'Clair' },
  { id: 'dark', name: 'Sombre' },
];

/** The first token of the SbColors mockup. */
const SURFACE_MUTED: ThemedToken = {
  name: 'surface-muted',
  value: { light: '#FAFAF8', dark: '#202428' },
  usage: 'Barre d’outils de l’éditeur.',
};

describe('ColorCard', () => {
  it('shows the name, the code, the values and the usage, as the SbColors mockup', () => {
    const { container } = render(
      <ul>
        <ColorCard token={SURFACE_MUTED} themes={THEMES} />
      </ul>,
    );

    expect(screen.getByRole('listitem')).toHaveTextContent(
      'surface-mutedvars.color.surfaceMuted#FAFAF8 · #202428Barre d’outils de l’éditeur.',
    );
    const halves = container.querySelectorAll('[aria-hidden="true"] > span');
    expect([...halves].map((half) => half.getAttribute('style'))).toEqual([
      'background: rgb(250, 250, 248);',
      'background: rgb(32, 36, 40);',
    ]);
  });

  it('leaves the half and the value of a theme without a value out', () => {
    render(
      <ul>
        <ColorCard token={{ ...SURFACE_MUTED, value: { light: '#FAFAF8' } }} themes={THEMES} />
      </ul>,
    );

    expect(screen.getByText('#FAFAF8')).toBeInTheDocument();
  });

  it('draws no half without themes', () => {
    const { container } = render(
      <ul>
        <ColorCard token={SURFACE_MUTED} />
      </ul>,
    );

    expect(container.querySelector('[aria-hidden="true"]')).toBeEmptyDOMElement();
  });

  it('renders nothing without a token', () => {
    const { container } = render(<ColorCard />);

    expect(container).toBeEmptyDOMElement();
  });
});
