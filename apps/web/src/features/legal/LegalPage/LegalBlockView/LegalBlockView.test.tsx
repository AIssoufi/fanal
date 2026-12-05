import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../../../test/router';
import type { LegalBlock } from '../../types';
import { LegalBlockView } from './LegalBlockView';

describe('LegalBlockView', () => {
  it.each([undefined, { kind: 'video' } as unknown as LegalBlock])(
    'renders nothing for %j',
    async (block) => {
      const { container } = await renderWithRouter({ ui: <LegalBlockView block={block} /> });

      expect(container).toBeEmptyDOMElement();
    },
  );

  it('writes a paragraph', async () => {
    await renderWithRouter({
      ui: <LegalBlockView block={{ kind: 'paragraph', parts: ['Fanal sert à découvrir.'] }} />,
    });

    expect(screen.getByText('Fanal sert à découvrir.').closest('p')).toBeInTheDocument();
  });

  it('writes a table as a list of terms and definitions', async () => {
    await renderWithRouter({
      ui: (
        <LegalBlockView
          block={{
            kind: 'table',
            rows: [
              { term: 'Éditeur', parts: ['Adam Issoufi, projet personnel'] },
              { term: 'Contact', parts: [{ kind: 'mail' }] },
            ],
          }}
        />
      ),
    });

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Éditeur',
      'Contact',
    ]);
    expect(screen.getAllByRole('definition').map((item) => item.textContent)).toEqual([
      'Adam Issoufi, projet personnel',
      'fanal@issoufi.fr',
    ]);
  });

  it('writes a bulleted list', async () => {
    await renderWithRouter({
      ui: <LegalBlockView block={{ kind: 'bullets', items: [['Un'], ['Deux']] }} />,
    });

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Un', 'Deux']);
  });
});
