import { lightTheme } from '@fanal/tokens';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { findAxeViolations } from '../../test/axe';
import { DocPage } from './DocPage';
import * as styles from './DocPage.css';

describe('DocPage', () => {
  it('shows the small capitals, the title, the lede and the sections', async () => {
    const { container } = render(
      <DocPage eyebrow="Fondations" title="Couleurs" lede="Des jetons.">
        <section>Surfaces</section>
      </DocPage>,
    );

    expect(screen.getByText('Fondations')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Couleurs' })).toBeInTheDocument();
    expect(screen.getByText('Des jetons.')).toBeInTheDocument();
    expect(screen.getByText('Surfaces')).toBeInTheDocument();
    expect(await findAxeViolations(container)).toEqual([]);
  });

  it('puts the details in the header, under the lede', () => {
    const { container } = render(<DocPage title="Couleurs" lede="Des jetons." details="Clair" />);

    expect(container.querySelector('header')).toHaveTextContent('CouleursDes jetons.Clair');
  });

  it('stays in the light theme, out of the styles of Storybook', () => {
    const { container } = render(<DocPage title="Couleurs" />);

    expect(container.firstElementChild).toHaveClass('sb-unstyled', lightTheme);
  });

  it('leaves the header out without a title, small capitals or lede', () => {
    const { container } = render(<DocPage lede={null}>Contenu</DocPage>);

    expect(container.querySelector('header')).toBeNull();
    expect(screen.getByText('Contenu')).toBeInTheDocument();
  });

  it('narrows the column for the page of a component', () => {
    const { container, rerender } = render(<DocPage>Contenu</DocPage>);
    expect(container.querySelector('article')).toHaveClass(styles.article.regular);

    rerender(<DocPage narrow>Contenu</DocPage>);
    expect(container.querySelector('article')).toHaveClass(styles.article.narrow);
  });

  it('renders without props', () => {
    const { container } = render(<DocPage />);

    expect(container.querySelector('article')).toBeEmptyDOMElement();
    expect(container.querySelector('article')).toHaveClass(styles.article.regular);
  });
});
