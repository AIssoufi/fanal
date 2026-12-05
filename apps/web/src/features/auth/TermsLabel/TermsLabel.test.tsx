import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { CheckboxField } from '../../../components/CheckboxField/CheckboxField';
import { renderWithRouter } from '../../../test/router';
import { TermsLabel } from './TermsLabel';

describe('TermsLabel', () => {
  it('names the checkbox and links to the terms of use and the privacy policy', async () => {
    await renderWithRouter({
      ui: (
        <CheckboxField>
          <TermsLabel />
        </CheckboxField>
      ),
    });

    expect(
      screen.getByRole('checkbox', {
        name: 'J’accepte les conditions d’utilisation et la politique de confidentialité.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'conditions d’utilisation' })).toHaveAttribute(
      'href',
      '/mentions-legales#conditions',
    );
    expect(screen.getByRole('link', { name: 'politique de confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });

  it('opens a page without ticking the box', async () => {
    const user = userEvent.setup();
    const { router } = await renderWithRouter({
      ui: (
        <CheckboxField>
          <TermsLabel />
        </CheckboxField>
      ),
    });

    await user.click(screen.getByRole('link', { name: 'politique de confidentialité' }));

    expect(screen.queryByRole('checkbox')?.matches(':checked') ?? false).toBe(false);
    expect(router.state.location.pathname).toBe('/confidentialite');
  });
});
