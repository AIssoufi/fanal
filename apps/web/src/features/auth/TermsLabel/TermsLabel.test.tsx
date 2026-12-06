import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { CheckboxField } from '../../../components/CheckboxField/CheckboxField';
import { renderWithRouter } from '../../../test/router';
import { TERMS_CHECKBOX_NAME } from './constants';
import { TermsLabel } from './TermsLabel';

/** Name of the link to the terms of use, which opens a new tab. */
const TERMS_LINK_NAME = 'conditions d’utilisation (nouvel onglet)';

/** Name of the link to the privacy policy, which opens a new tab. */
const PRIVACY_LINK_NAME = 'politique de confidentialité (nouvel onglet)';

/**
 * Renders the label in the checkbox of the forms, named as they name it.
 *
 * @returns The router of the page.
 */
async function renderTermsBox() {
  return renderWithRouter({
    ui: (
      <CheckboxField aria-label={TERMS_CHECKBOX_NAME}>
        <TermsLabel />
      </CheckboxField>
    ),
  });
}

describe('TermsLabel', () => {
  it('names the checkbox with the sentence alone', async () => {
    await renderTermsBox();

    expect(
      screen.getByRole('checkbox', {
        name: 'J’accepte les conditions d’utilisation et la politique de confidentialité.',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^J’accepte les/u)).toHaveTextContent(
      /^J’accepte les conditions d’utilisation et la politique de confidentialité\.$/u,
    );
  });

  it('opens the terms of use and the privacy policy in a new tab', async () => {
    await renderTermsBox();

    const terms = screen.getByRole('link', { name: TERMS_LINK_NAME });
    expect(terms).toHaveAttribute('href', '/mentions-legales#conditions');
    expect(terms).toHaveAttribute('target', '_blank');
    const privacy = screen.getByRole('link', { name: PRIVACY_LINK_NAME });
    expect(privacy).toHaveAttribute('href', '/confidentialite');
    expect(privacy).toHaveAttribute('target', '_blank');
  });

  it('leaves the box and the page as they are when a link is pressed', async () => {
    const { router } = await renderTermsBox();

    // A plain click: user-event ticks the box of any label clicked, while the browsers, as jsdom,
    // let the link take the click. The journey of the sign-up checks it in Chromium.
    fireEvent.click(screen.getByRole('link', { name: PRIVACY_LINK_NAME }));

    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(router.state.location.pathname).toBe('/');
  });
});
