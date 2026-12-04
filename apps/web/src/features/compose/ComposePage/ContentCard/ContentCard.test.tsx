import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { ContentCard, type ContentCardProps } from './ContentCard';

/** A link longer than the 23 characters that X counts for it. */
const LINK = 'https://maisonlumen.fr/suspensions/opaline-en-verre-souffle';

/**
 * Renders the section with a text that the user types, as the editor does.
 *
 * @param props Props other than the text.
 * @returns The changes of the text that the section told.
 */
function renderTyped(props: Omit<ContentCardProps, 'body' | 'onBodyChange'> = {}) {
  const onBodyChange = vi.fn();

  /** Keeps the text that the user types. */
  function Typed() {
    const [body, setBody] = useState('');
    return (
      <ContentCard
        {...props}
        body={body}
        onBodyChange={(next) => {
          setBody(next);
          onBodyChange(next);
        }}
      />
    );
  }

  render(<Typed />);
  return onBodyChange;
}

describe('ContentCard', () => {
  it('renders without props: the labelled text area, empty, and no counter', () => {
    render(<ContentCard />);

    expect(screen.getByRole('textbox', { name: 'Contenu' })).toHaveValue('');
    expect(screen.getByText('Un seul texte, adapté à chaque réseau')).toBeInTheDocument();
    expect(screen.queryByText(/ \/ /u)).not.toBeInTheDocument();
  });

  it('tells each change of the text', async () => {
    const onBodyChange = renderTyped();

    await userEvent.type(screen.getByRole('textbox', { name: 'Contenu' }), 'Oui');

    expect(onBodyChange).toHaveBeenLastCalledWith('Oui');
  });

  it('counts the text for each network, a link as 23 on X', () => {
    render(<ContentCard body={`Voir ${LINK}`} networks={['linkedin', 'x']} />);

    expect(screen.getByText('LinkedIn').parentElement).toHaveTextContent('LinkedIn64 / 3 000');
    expect(screen.getByText('X').parentElement).toHaveTextContent('X28 / 280');
  });

  it('tells a text too long for a network', () => {
    render(<ContentCard body={'a'.repeat(292)} networks={['x', 'tiktok']} />);

    expect(
      screen.getByText('Ce texte dépasse de 12 caractères la limite de X.'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/limite de TikTok/u)).not.toBeInTheDocument();
  });

  it('locks the text when it may not change', async () => {
    const onBodyChange = vi.fn();
    render(<ContentCard body="Lu" readOnly onBodyChange={onBodyChange} />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Contenu' }), 'x');

    expect(onBodyChange).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox', { name: 'Contenu' })).toHaveValue('Lu');
  });

  it('shows no toolbar on a locked text', () => {
    render(<ContentCard body="Lu" readOnly />);

    expect(screen.queryByRole('button', { name: 'Insérer un emoji' })).toBeNull();
  });

  it('inserts an emoji and a link at the cursor of the text', async () => {
    const user = userEvent.setup();
    const onBodyChange = renderTyped({ networks: ['x'] });
    const textArea = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Contenu' });
    await user.type(textArea, 'Venez voir');
    textArea.setSelectionRange(5, 5);

    await user.click(screen.getByRole('button', { name: 'Insérer un emoji' }));
    await user.click(screen.getByRole('button', { name: 'étincelles' }));

    expect(textArea).toHaveValue('Venez ✨ voir');
    expect(textArea).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Insérer un lien' }));
    await user.keyboard(`${LINK}{Enter}`);

    expect(onBodyChange).toHaveBeenLastCalledWith(`Venez ✨ ${LINK} voir`);
    expect(screen.getByText('X', { selector: 'strong' }).parentElement).toHaveTextContent(
      '36 / 280',
    );
  });

  it('tells what the text lacks under the editor, and marks it invalid', () => {
    render(<ContentCard id="texte" error="Écrivez le texte de la publication." />);

    const textArea = screen.getByRole('textbox', { name: 'Contenu' });
    expect(textArea).toHaveAttribute('id', 'texte');
    expect(textArea).toBeInvalid();
    expect(textArea).toHaveAccessibleDescription('Écrivez le texte de la publication.');
  });

  it('marks nothing for a blank error', () => {
    render(<ContentCard error=" " />);

    expect(screen.getByRole('textbox', { name: 'Contenu' })).toBeValid();
    expect(screen.getByRole('textbox', { name: 'Contenu' })).not.toHaveAttribute(
      'aria-describedby',
    );
  });

  it('has no accessibility violation', async () => {
    const { container } = render(
      <ContentCard body="Bonjour" networks={['facebook', 'x']} error="Trop long." />,
    );

    expect(await findAxeViolations(container)).toEqual([]);
  });
});
