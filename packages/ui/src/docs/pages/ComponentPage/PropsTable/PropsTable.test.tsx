import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../../test/axe';
import { PropsTable } from './PropsTable';

describe('PropsTable', () => {
  it('shows one row per property under the French headers', async () => {
    const { container } = render(
      <PropsTable
        rows={[
          { name: 'children', type: 'ReactNode', defaultValue: '', description: 'Libellé' },
          {
            name: 'variant',
            type: '"primary" | "secondary"',
            defaultValue: "'secondary'",
            description: 'Rôle de l’action, `primary` une fois par zone',
          },
        ]}
      />,
    );

    expect(screen.getAllByRole('columnheader').map(({ textContent }) => textContent)).toEqual([
      'Nom',
      'Type',
      'Par défaut',
      'Description',
    ]);
    const [, children, variant] = screen.getAllByRole('row');
    expect(
      within(children ?? container)
        .getAllByRole('cell')
        .map(({ textContent }) => textContent),
    ).toEqual(['children', 'ReactNode', '—', 'Libellé']);
    expect(variant).toHaveTextContent('Rôle de l’action, primary une fois par zone');
    expect(within(variant ?? container).getByText('primary').tagName).toBe('CODE');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('shows a dash for a property without type or description', () => {
    render(<PropsTable rows={[{ name: 'gap', type: '', defaultValue: '', description: '' }]} />);

    expect(screen.getAllByRole('cell').map(({ textContent }) => textContent)).toEqual([
      'gap',
      '—',
      '—',
      '—',
    ]);
  });

  it('renders nothing without properties', () => {
    const { container } = render(<PropsTable />);

    expect(container).toBeEmptyDOMElement();
  });
});
