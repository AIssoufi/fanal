import { lightTheme } from '@fanal/tokens';
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { ComponentPage } from './ComponentPage';

describe('ComponentPage', () => {
  it('shows the head, the main story and every section of SbButtonDocs, in order', async () => {
    const { container } = render(
      <ComponentPage
        breadcrumb="Composants / Actions"
        name="Button"
        description="Déclenche une action."
        links={[{ label: 'Code source', href: 'https://github.com/AIssoufi/fanal' }]}
        story={<button type="button">Programmer</button>}
        code={<pre>{'<Button variant="primary">Programmer</Button>'}</pre>}
        variants={[
          { id: 'primary', name: 'Principal', story: <span>Programmer</span> },
          { id: 'ghost', name: 'Discret', story: <span>Retirer</span> },
        ]}
        usage={{ do: ['Une seule action principale par écran.'], dont: ['Deux principaux.'] }}
        a11y={['Élément `button` natif.']}
        propRows={[
          { name: 'isLoading', type: 'boolean', defaultValue: 'false', description: 'En cours' },
        ]}
        tokens={['accent']}
      />,
    );

    expect(container.firstElementChild).toHaveClass(lightTheme);
    expect(screen.getByRole('heading', { level: 1, name: 'Button' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Afficher le code' })).toBeInTheDocument();
    expect(
      screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent),
    ).toEqual(['Variantes', 'Usage', 'Accessibilité', 'Propriétés', 'Jetons utilisés']);
    expect(screen.getByText('Tableau généré depuis les types du composant.')).toBeInTheDocument();
    const a11ySection = screen.getByRole('heading', { name: 'Accessibilité' }).closest('section');
    expect(within(a11ySection ?? container).getByText('button').tagName).toBe('CODE');
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('leaves out the frame and the sections without content', () => {
    render(<ComponentPage name="Spinner" usage={{ do: [], dont: [] }} />);

    expect(screen.getByRole('heading', { level: 1, name: 'Spinner' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
    expect(screen.queryByText('Thème clair')).toBeNull();
  });

  it('renders without props', () => {
    render(<ComponentPage />);

    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });
});
