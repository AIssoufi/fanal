import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { TypographyPage } from './TypographyPage';

describe('TypographyPage', () => {
  it('shows the families and the scale of tokens.json, as the SbTypography mockup', async () => {
    const { container } = render(<TypographyPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Typographie' })).toBeInTheDocument();
    expect(
      screen.getByText(
        'Deux familles et douze styles. Un style se prend entier (taille, interligne, graisse) : ' +
          'on ne compose pas une taille avec un autre interligne.',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Titres, chiffres clés, nom du produit. Graisses 600 et 700.'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Texte, libellés, boutons, champs. Graisses 400 et 600.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Échelle' })).toBeInTheDocument();
    expect(screen.getAllByRole('columnheader').map(({ textContent }) => textContent)).toEqual([
      'Style',
      'Exemple',
      'Usage',
    ]);
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('writes each style in itself, with its values and its usage', () => {
    render(<TypographyPage />);

    const rows = screen.getAllByRole('row').slice(1);
    expect(rows).toHaveLength(12);
    const [displayXl] = rows;
    expect(displayXl).toHaveTextContent(
      'display-xl32px / 38px · 600Nouvelle publicationTitre de page, un par écran.',
    );
    expect(within(displayXl ?? document.body).getByText('Nouvelle publication')).toHaveAttribute(
      'style',
      expect.stringContaining(
        'font-size: 32px; line-height: 38px; font-weight: 600; letter-spacing: -0.01em;',
      ),
    );
  });

  it('counts the families and the styles it gets', () => {
    render(
      <TypographyPage
        families={{ sans: 'Inter, sans-serif' }}
        groups={[
          {
            name: 'Texte',
            family: 'sans',
            styles: [
              {
                name: 'body',
                fontSize: '14px',
                lineHeight: '21px',
                fontWeight: 400,
                sample: 'Bonjour',
                usage: 'Texte courant.',
              },
            ],
          },
        ]}
      />,
    );

    expect(screen.getByText(/^Une famille et un style\./)).toBeInTheDocument();
    expect(screen.getAllByRole('row')).toHaveLength(2);
  });

  it('renders without families or styles', () => {
    render(<TypographyPage families={{}} groups={[]} />);

    expect(screen.getByText(/^Zéro familles et zéro styles\./)).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).toBeNull();
  });
});
