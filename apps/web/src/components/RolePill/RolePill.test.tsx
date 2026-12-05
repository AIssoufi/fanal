import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { RolePill } from './RolePill';
import { rolePill } from './RolePill.css';

describe('RolePill', () => {
  it('renders nothing without props', () => {
    const { container } = render(<RolePill />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each([null, '', 'owner', 'Admin', 42, {}])('renders nothing for the role %j', (role) => {
    const { container } = render(<RolePill role={role} />);

    expect(container).toBeEmptyDOMElement();
  });

  it.each([
    ['admin', 'Administrateur', true],
    ['editor', 'Rédacteur', false],
    ['viewer', 'Lecteur', false],
  ] as const)('writes %s as « %s », on the accent tint: %s', (role, label, isAdmin) => {
    render(<RolePill role={role} />);

    expect(screen.getByText(label)).toHaveClass(rolePill({ admin: isAdmin }));
  });

  it('adds the class it is given', () => {
    render(<RolePill role="editor" className="custom" />);

    expect(screen.getByText('Rédacteur')).toHaveClass('custom');
  });
});
