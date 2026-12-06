import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../test/axe';
import { DoneStep } from './DoneStep';

describe('DoneStep', () => {
  it('tells the account added and where it now appears', async () => {
    const titleRef = createRef<HTMLParagraphElement>();
    const { container } = render(<DoneStep network="youtube" titleRef={titleRef} />);

    const title = screen.getByText('Compte YouTube connecté');
    expect(titleRef.current).toBe(title);
    expect(title).toHaveAttribute('tabindex', '-1');
    expect(
      screen.getByText(
        'Il apparaît maintenant dans la liste des comptes et dans le choix des comptes lors d’une nouvelle publication.',
      ),
    ).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it.each([undefined, '', 'myspace'])('says « Compte connecté » for %j', (network) => {
    render(<DoneStep network={network} />);

    expect(screen.getByText('Compte connecté')).toBeInTheDocument();
  });
});
