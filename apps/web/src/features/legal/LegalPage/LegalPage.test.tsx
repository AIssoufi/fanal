import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { renderWithRouter } from '../../../test/router';
import type { LegalDocument } from '../types';
import { LegalPage } from './LegalPage';

/** A short legal page. */
const DOCUMENT: LegalDocument = {
  title: 'Mentions légales',
  lead: 'Qui édite Fanal.',
  sections: [
    { id: 'editeur', title: 'Éditeur', blocks: [{ kind: 'paragraph', parts: ['Adam.'] }] },
    { id: 'marques', title: 'Marques', blocks: [] },
  ],
  otherPage: { to: '/confidentialite', label: 'Politique de confidentialité' },
};

describe('LegalPage', () => {
  it('renders nothing without a document', async () => {
    const { container } = await renderWithRouter({ ui: <LegalPage /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('gives the date, the title, the sections under their anchors and the other page', async () => {
    const { container } = await renderWithRouter({ ui: <LegalPage document={DOCUMENT} /> });

    const article = screen.getByRole('article');
    expect(article.firstElementChild).toHaveTextContent('Dernière mise à jour : 5 décembre 2026');
    expect(screen.getByRole('heading', { level: 1, name: 'Mentions légales' })).toBeVisible();
    expect(screen.getByText('Qui édite Fanal.')).toBeVisible();
    expect(screen.getByRole('heading', { level: 2, name: 'Éditeur' })).toHaveAttribute(
      'id',
      'editeur',
    );
    expect(screen.getByRole('region', { name: 'Éditeur' })).toHaveTextContent('Adam.');
    const contents = screen.getByRole('navigation', { name: 'Sur cette page' });
    expect(within(contents).getByRole('link', { name: 'Marques' })).toHaveAttribute(
      'href',
      '#marques',
    );
    const footer = screen.getByText('Fanal · Démo technique').parentElement ?? article;
    expect(footer.tagName).toBe('FOOTER');
    expect(
      within(footer).getByRole('link', { name: 'Politique de confidentialité' }),
    ).toHaveAttribute('href', '/confidentialite');
    expect(await findAxeViolations(container)).toEqual([]);
  });
});
