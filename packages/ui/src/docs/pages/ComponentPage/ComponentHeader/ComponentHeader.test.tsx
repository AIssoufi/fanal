import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { ComponentHeader } from './ComponentHeader';

/** Description of Button in the SbButtonDocs mockup. */
const BUTTON_DESCRIPTION =
  'Déclenche une action : enregistrer, programmer, envoyer. Une seule action principale par ' +
  'écran ; les autres sont secondaires ou discrètes.';

/** Address of the sheet of Button in the repository. */
const SHEET_URL =
  'https://github.com/AIssoufi/fanal/blob/main/docs/design-system/components/Button/README.md';

describe('ComponentHeader', () => {
  it('shows the groups, the name, the pills, the description and the links', async () => {
    const { container } = render(
      <ComponentHeader
        breadcrumb="Composants / Actions"
        name="Button"
        description={BUTTON_DESCRIPTION}
        links={[
          { label: 'Code source', href: 'https://github.com/AIssoufi/fanal/blob/main/a.tsx' },
          { label: 'Fiche du design system', href: SHEET_URL },
        ]}
      />,
    );

    expect(screen.getByText('Composants / Actions')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Button' })).toBeInTheDocument();
    expect(screen.getByText('Stable')).toBeInTheDocument();
    expect(screen.getByText('axe : 0 violation')).toBeInTheDocument();
    expect(screen.getByText(BUTTON_DESCRIPTION)).toBeInTheDocument();
    const links = screen.getAllByRole('link');
    expect(links.map(({ textContent }) => textContent)).toEqual([
      'Code source',
      'Fiche du design system',
    ]);
    expect(links[1]).toHaveAttribute('href', SHEET_URL);
    expect(links[1]).toHaveAttribute('target', '_blank');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves out the groups, the description and the links without them', () => {
    const { container } = render(<ComponentHeader name="Spinner" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Spinner' })).toBeInTheDocument();
    expect(container.querySelector('p')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('header')?.childElementCount).toBe(1);
  });

  it('renders without props', () => {
    render(<ComponentHeader />);

    expect(screen.getByRole('heading', { level: 1 })).toBeEmptyDOMElement();
    expect(screen.getByText('Stable')).toBeInTheDocument();
  });
});
