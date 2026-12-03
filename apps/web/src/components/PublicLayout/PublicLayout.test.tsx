import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithRouter } from '../../test/router';
import { PublicLayout } from './PublicLayout';

describe('PublicLayout', () => {
  it('puts its content in the main landmark, without navigation', () => {
    render(
      <PublicLayout>
        <h1>Se connecter</h1>
      </PublicLayout>,
    );

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('heading'));
    expect(screen.queryByRole('navigation')).toBeNull();
  });

  it('renders an empty main landmark without any prop', async () => {
    await renderWithRouter({ ui: <PublicLayout /> });

    expect(screen.getByRole('main')).toBeEmptyDOMElement();
  });
});
