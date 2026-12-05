import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../../../test/router';
import type { LegalPart } from '../../types';
import { LegalText } from './LegalText';

describe('LegalText', () => {
  it('renders nothing without parts', async () => {
    const { container } = await renderWithRouter({ ui: <LegalText /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('writes words, a mark to complete, the contact address and a link to the other page', async () => {
    const { container } = await renderWithRouter({
      ui: (
        <p>
          <LegalText
            parts={[
              'Écrivez à ',
              { kind: 'mail' },
              ', lisez la ',
              { kind: 'link', to: '/confidentialite', text: 'politique de confidentialité' },
              ' : ',
              { kind: 'placeholder', text: '[À COMPLÉTER PAR ADAM]' },
            ]}
          />
        </p>
      ),
    });

    expect(container).toHaveTextContent(
      'Écrivez à fanal@issoufi.fr, lisez la politique de confidentialité : [À COMPLÉTER PAR ADAM]',
    );
    expect(screen.getByRole('link', { name: 'fanal@issoufi.fr' })).toHaveAttribute(
      'href',
      'mailto:fanal@issoufi.fr',
    );
    expect(screen.getByRole('link', { name: 'politique de confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
    expect(screen.getByText('[À COMPLÉTER PAR ADAM]').tagName).toBe('MARK');
  });

  it('leaves out a part of an unknown kind', async () => {
    const parts = ['Avant', { kind: 'video' } as unknown as LegalPart, 'après'];
    const { container } = await renderWithRouter({ ui: <LegalText parts={parts} /> });

    expect(container).toHaveTextContent(/^Avantaprès$/u);
  });
});
