import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { ComponentGroupCards } from './ComponentGroupCards';

/** Groups of the tests. */
const GROUPS = [
  {
    name: 'Actions',
    firstTitle: 'Composants/Actions/Button',
    components: ['Button', 'IconButton', 'SegmentedControl'],
  },
  { name: 'Navigation', firstTitle: 'Composants/Navigation/NavItem', components: ['NavItem'] },
];

describe('ComponentGroupCards', () => {
  it('counts and names the components of each group, as the SbWelcome mockup', async () => {
    const { container } = render(<ComponentGroupCards groups={GROUPS} />);

    const links = screen.getAllByRole('link');
    expect(links.map(({ textContent }) => textContent)).toEqual([
      'Actions3Button, IconButton, SegmentedControl',
      'Navigation1NavItem',
    ]);
    expect(links[0]).toHaveAttribute('href', './?path=/story/composants-actions-button');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('renders nothing without groups', () => {
    const { container } = render(<ComponentGroupCards />);

    expect(container).toBeEmptyDOMElement();
  });

  it('keeps a group without components, counted zero', () => {
    render(<ComponentGroupCards groups={[{ name: 'Vide', firstTitle: '', components: [] }]} />);

    expect(screen.getByRole('link')).toHaveTextContent('Vide0');
  });
});
