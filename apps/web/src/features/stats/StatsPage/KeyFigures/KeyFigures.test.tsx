import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { KeyFigures } from './KeyFigures';

/**
 * Reads the figures as their label, value and hint, in order.
 *
 * @returns One entry per figure.
 */
function readFigures(): string[][] {
  return screen
    .getAllByRole('term')
    .map((term) => [
      term.textContent,
      ...Array.from(term.parentElement?.querySelectorAll('dd') ?? [], (detail) =>
        detail.textContent.replace(/\s/gu, ' '),
      ),
    ]);
}

describe('KeyFigures', () => {
  it('shows the four figures of the mockup with what they count', async () => {
    const { container } = render(
      <KeyFigures posts={38} accounts={5} impressions={52_400} interactions={2310} />,
    );

    expect(readFigures()).toEqual([
      ['Publications', '38', 'sur 5 comptes'],
      ['Impressions', '52 400', 'nombre d’affichages'],
      ['Interactions', '2 310', 'réactions, commentaires, partages'],
      ['Taux d’interaction', '4,4 %', 'interactions ÷ impressions'],
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('reads 0 for every missing figure', () => {
    render(<KeyFigures />);

    expect(readFigures().map(([label, value, hint]) => [label, value, hint])).toEqual([
      ['Publications', '0', 'sur 0 compte'],
      ['Impressions', '0', 'nombre d’affichages'],
      ['Interactions', '0', 'réactions, commentaires, partages'],
      ['Taux d’interaction', '0 %', 'interactions ÷ impressions'],
    ]);
  });
});
