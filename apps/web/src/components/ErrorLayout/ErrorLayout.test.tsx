import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../test/router';
import { ErrorLayout } from './ErrorLayout';

/** Paths of a lit lantern: three of its outline and one of its rays, which an unlit one lacks. */
const LIT_PATH_COUNT = 4;

describe('ErrorLayout', () => {
  it('links the brand to the dashboard, with a lit lantern, by default', async () => {
    await renderWithRouter({ ui: <ErrorLayout /> });

    const brand = screen.getByRole('link', { name: 'Fanal, tableau de bord' });
    expect(screen.getByRole('banner')).toContainElement(brand);
    expect(brand).toHaveAttribute('href', '/');
    expect(brand.querySelectorAll('path')).toHaveLength(LIT_PATH_COUNT);
    expect(screen.getByRole('main')).toBeEmptyDOMElement();
  });

  it('shows its content in the main landmark', async () => {
    await renderWithRouter({ ui: <ErrorLayout>Contenu</ErrorLayout> });

    expect(screen.getByRole('main')).toHaveTextContent('Contenu');
  });

  it('shows a plain brand and an unlit lantern, without a router, when the service is down', () => {
    const { container } = render(<ErrorLayout isServiceDown>Contenu</ErrorLayout>);

    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.getByRole('banner')).toHaveTextContent('Fanal');
    expect(container.querySelectorAll('svg path')).toHaveLength(LIT_PATH_COUNT - 1);
  });
});
