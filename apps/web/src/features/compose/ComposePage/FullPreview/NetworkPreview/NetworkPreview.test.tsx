import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { MOCK_ACCOUNTS } from '../../../../../mocks/accounts/constants';
import { MOCK_MEDIA_SEEDS } from '../../../../../mocks/media/constants';
import { mockMediaState } from '../../../../../mocks/media/state';
import { toMockMedia } from '../../../../../mocks/media/utils';
import { findAxeViolations } from '../../../../../test/axe';
import { PREVIEW_LINES_PROPERTY } from '../../PreviewPost/constants';
import { mediaRecipe } from '../../PreviewPost/PreviewPost.css';
import { NetworkPreview } from './NetworkPreview';

/** The LinkedIn page and the X account of Maison Lumen, as the mocks answer them. */
const LINKEDIN = MOCK_ACCOUNTS.find(({ network }) => network === 'linkedin');
const X = MOCK_ACCOUNTS.find(({ network }) => network === 'x');

/** Signature of the Facebook page of the mocks, which ends its posts. */
const FACEBOOK_SIGNATURE = 'Maison Lumen, atelier de luminaires · #maisonlumen';

/**
 * Gives the text of the post of the column, which the signature of the account may end.
 *
 * @param text Start of the text of the post.
 * @returns Its paragraph.
 */
function postText(text: string): HTMLElement {
  return within(screen.getByRole('article')).getByText((content) => content.startsWith(text));
}

describe('NetworkPreview', () => {
  it('renders nothing without props', () => {
    const { container } = render(<NetworkPreview />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing without an account on the network', () => {
    const { container } = render(<NetworkPreview network="linkedin" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the network, the count, the post and the note of the network', async () => {
    render(
      <NetworkPreview
        network="linkedin"
        account={LINKEDIN}
        body="Nos suspensions arrivent jeudi."
        when="10 déc. à 09 h 30"
      />,
    );

    const column = screen.getByRole('region', { name: 'LinkedIn' });
    expect(within(column).getByText('31 / 3 000')).toBeInTheDocument();
    expect(within(column).getByText('Page entreprise · 10 déc. à 09 h 30')).toBeInTheDocument();
    expect(
      within(column).getByText(
        'LinkedIn n’affiche que les 3 premières lignes : la première phrase doit donner envie de lire la suite.',
      ),
    ).toBeInTheDocument();
    expect(
      postText('Nos suspensions arrivent jeudi.').style.getPropertyValue(PREVIEW_LINES_PROPERTY),
    ).toBe('3');
    expect(await findAxeViolations(column)).toEqual([]);
  });

  it('ends the post of the Facebook page with its signature, which the count includes', () => {
    const facebook = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');
    render(<NetworkPreview network="facebook" account={facebook} body="Texte" />);

    expect(postText('Texte').textContent).toBe(`Texte\n\n${FACEBOOK_SIGNATURE}`);
    const count = 'Texte'.length + 2 + Array.from(FACEBOOK_SIGNATURE).length;
    expect(screen.getByText(`${String(count)} / 63 206`)).toBeInTheDocument();
  });

  it('cuts the text after the lines that the network shows on the device', () => {
    const facebook = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');
    const { rerender } = render(
      <NetworkPreview network="facebook" account={facebook} body="Texte" device="desktop" />,
    );
    expect(postText('Texte').style.getPropertyValue(PREVIEW_LINES_PROPERTY)).toBe('20');

    rerender(<NetworkPreview network="facebook" account={facebook} body="Texte" device="mobile" />);
    expect(postText('Texte').style.getPropertyValue(PREVIEW_LINES_PROPERTY)).toBe('6');
  });

  it('shows the first media at the height of the device', () => {
    const facebook = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');
    const media = MOCK_MEDIA_SEEDS.slice(0, 1).map((seed) =>
      toMockMedia({ seed, state: mockMediaState }),
    );
    const { rerender } = render(
      <NetworkPreview network="facebook" account={facebook} media={media} device="desktop" />,
    );
    expect(screen.getByRole('img')).toHaveClass(mediaRecipe({ size: 'desktop' }));

    rerender(
      <NetworkPreview network="facebook" account={facebook} media={media} device="mobile" />,
    );
    expect(screen.getByRole('img')).toHaveClass(mediaRecipe({ size: 'mobile' }));
  });

  it('draws an unknown device as a computer', () => {
    const facebook = MOCK_ACCOUNTS.find(({ network }) => network === 'facebook');
    render(
      // @ts-expect-error: a device that the code does not know, as from an old caller.
      <NetworkPreview network="facebook" account={facebook} body="Texte" device="tablet" />,
    );

    expect(postText('Texte').style.getPropertyValue(PREVIEW_LINES_PROPERTY)).toBe('20');
  });

  it('tells a text too long for X under the post, not inside it', () => {
    render(<NetworkPreview network="x" account={X} body={'a'.repeat(292)} />);

    expect(screen.getByText('292 / 280')).toBeInTheDocument();
    const note = screen.getByText('Ce texte dépasse de 12 caractères la limite de X.');
    expect(screen.getByRole('article')).not.toContainElement(note);
  });

  it('tells a text that fits X', () => {
    render(<NetworkPreview network="x" account={X} body="Bonjour" />);

    expect(screen.getByText('Le texte tient dans la limite de X.')).toBeInTheDocument();
  });

  it('tells that the thread goes out right after, as the FullPreview mockup', () => {
    render(<NetworkPreview network="x" account={X} body="Bonjour" messageCount={3} />);

    expect(
      screen.getByText(
        'Le texte tient dans la limite de X. Le fil de 3 messages sera publié juste après.',
      ),
    ).toBeInTheDocument();
  });
});
