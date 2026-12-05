import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { renderWithRouter } from '../../test/router';
import { LegalLinks } from './LegalLinks';
import type { LegalLinksAlign } from './types';

describe('LegalLinks', () => {
  it('links to the two legal pages, under « Informations légales »', async () => {
    const { container } = await renderWithRouter({ ui: <LegalLinks /> });

    const links = within(screen.getByRole('navigation', { name: 'Informations légales' }));
    expect(links.getByRole('link', { name: 'Mentions légales' })).toHaveAttribute(
      'href',
      '/mentions-legales',
    );
    expect(links.getByRole('link', { name: 'Confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('gives the full name of the privacy policy, at the start, as the profile', async () => {
    await renderWithRouter({ ui: <LegalLinks align="start" hasFullPrivacyName /> });

    expect(screen.getByRole('link', { name: 'Politique de confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });

  it('centers the links for an unknown alignment', async () => {
    const { container: centered } = await renderWithRouter({ ui: <LegalLinks /> });
    const { container: unknown } = await renderWithRouter({
      ui: <LegalLinks align={'right' as LegalLinksAlign} />,
    });

    expect(unknown.querySelector('nav')?.className).toBe(centered.querySelector('nav')?.className);
  });
});
