import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { DesignRulesPage } from './DesignRulesPage';

describe('DesignRulesPage', () => {
  it('shows the rules of the README, their headings under the title', async () => {
    const { container } = render(<DesignRulesPage />);

    expect(screen.getByText('Guides')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Règles de conception' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Valeurs' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Danger' })).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('takes the section from the README it gets, and nothing else', () => {
    render(
      <DesignRulesPage readme={'## Règles de conception\n\nUne règle.\n\n## Annexe\n\nFin.'} />,
    );

    expect(screen.getByText('Une règle.')).toBeInTheDocument();
    expect(screen.queryByText('Fin.')).toBeNull();
  });

  it('keeps the title without the section', () => {
    render(<DesignRulesPage readme="" />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Règles de conception');
  });
});
