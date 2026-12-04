import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../../../test/axe';
import { SentStep } from './SentStep';

describe('SentStep', () => {
  it('tells the address, the role and how long the link lasts, and takes the focus', async () => {
    const { container } = render(<SentStep email="lea@maisonlumen.fr" role="editor" />);

    const title = screen.getByText('Invitation envoyée à lea@maisonlumen.fr');
    expect(title).toHaveFocus();
    expect(
      screen.getByText(
        'Rôle rédacteur. Le lien d’invitation reste valable 7 jours. Le nouveau membre apparaîtra dans l’équipe dès qu’il l’aura accepté.',
      ),
    ).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders nothing without an address', () => {
    const { container } = render(<SentStep />);

    expect(container).toBeEmptyDOMElement();
  });

  it('leaves the role out when it is unknown', () => {
    render(<SentStep email="lea@maisonlumen.fr" role="owner" />);

    expect(screen.getByText(/^Le lien d’invitation reste valable 7 jours\./)).toBeInTheDocument();
  });
});
