import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import type { DeletionResult } from '../../store/deletionResultStore';
import { DeletionResultMessage } from './DeletionResultMessage';

/** A result, with the title and the text of the mockup. */
interface ResultCase {
  /** How the deletion ended. */
  result: DeletionResult;
  /** Title of the message. */
  title: string;
  /** Text of the message. */
  text: string;
}

const RESULT_CASES: ResultCase[] = [
  {
    result: 'deleted',
    title: 'Compte supprimé',
    text: 'Vos sessions sont fermées sur tous vos appareils.',
  },
  {
    result: 'unconfirmed',
    title: 'Suppression à vérifier',
    text: 'Connectez-vous pour vérifier. Si votre compte s’ouvre, recommencez la suppression depuis votre profil. S’il est supprimé, votre mot de passe est refusé, et la connexion avec Google ouvre une nouvelle inscription.',
  },
];

describe('DeletionResultMessage', () => {
  it.each(RESULT_CASES)(
    'tells the result « $result » and takes the focus',
    async ({ result, title, text }) => {
      const { container } = render(<DeletionResultMessage result={result} />);

      const message = screen.getByRole('status');
      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText(text)).toBeInTheDocument();
      expect(message).toHaveTextContent(`${title}${text}`);
      expect(message).toHaveFocus();
      expect(message).toHaveAttribute('tabindex', '-1');
      expect(await findAxeViolations(container)).toEqual([]);
    },
  );

  it('sets the two results apart by their box and their icon', () => {
    const { container: deleted } = render(<DeletionResultMessage result="deleted" />);
    const { container: unconfirmed } = render(<DeletionResultMessage result="unconfirmed" />);

    const [deletedBox, unconfirmedBox] = screen.getAllByRole('status');
    expect(unconfirmedBox?.className).not.toBe(deletedBox?.className);
    expect(unconfirmed.querySelector('svg')?.innerHTML).not.toBe(
      deleted.querySelector('svg')?.innerHTML,
    );
  });

  it('leaves the focus where the user moved it when the page renders again', () => {
    const page = (
      <>
        <DeletionResultMessage result="unconfirmed" />
        <button type="button">Se connecter</button>
      </>
    );
    const { rerender } = render(page);
    screen.getByRole('button', { name: 'Se connecter' }).focus();

    rerender(page);

    expect(screen.getByRole('button', { name: 'Se connecter' })).toHaveFocus();
  });
});
