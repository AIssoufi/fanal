import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { DocMarkdown } from './DocMarkdown';

/** A section of a README, with what the README of the design system writes. */
const SECTION = [
  'Elles priment sur une maquette.',
  '',
  '### Valeurs',
  '',
  '- Des jetons : `tokens.json`, **jamais** de valeur en dur.',
  '',
  '#### Tailles',
  '',
  '| Écran | Hauteur |',
  '| --- | --- |',
  '| Téléphone | 48 px |',
  '',
  '[Fanal](https://fanal.issoufi.fr)',
].join('\n');

describe('DocMarkdown', () => {
  it('shows the Markdown in plain elements, the headings one level up', async () => {
    const { container } = render(
      <main>
        <h1>Règles de conception</h1>
        <DocMarkdown markdown={SECTION} />
      </main>,
    );

    expect(screen.getByRole('heading', { level: 2, name: 'Valeurs' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Tailles' })).toBeInTheDocument();
    expect(screen.getByText('tokens.json').tagName).toBe('CODE');
    expect(screen.getByRole('table')).toHaveTextContent('Téléphone 48 px');
    expect(screen.getByRole('link', { name: 'Fanal' })).toHaveAttribute(
      'href',
      'https://fanal.issoufi.fr',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('puts the blocks right inside the prose, so its spacing reaches them', () => {
    const { container } = render(<DocMarkdown markdown={'Premier.\n\nSecond.'} />);

    const prose = container.firstElementChild;
    expect([...(prose?.children ?? [])].map(({ tagName }) => tagName)).toEqual(['P', 'P']);
  });

  it('keeps a single paragraph inside the prose', () => {
    const { container } = render(<DocMarkdown markdown="Seul." />);

    expect(container.firstElementChild?.firstElementChild).toHaveTextContent('Seul.');
  });

  it.each([
    ['without props', undefined],
    ['for an empty text', ''],
    ['for blank lines', '\n  \n'],
  ])('renders nothing %s', (_case, markdown) => {
    const { container } = render(<DocMarkdown markdown={markdown} />);

    expect(container).toBeEmptyDOMElement();
  });
});
