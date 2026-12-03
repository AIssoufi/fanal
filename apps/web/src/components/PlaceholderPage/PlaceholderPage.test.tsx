import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { PlaceholderPage } from './PlaceholderPage';

describe('PlaceholderPage', () => {
  it('shows the title of the page and sets the title of the tab', () => {
    render(<PlaceholderPage title="Brouillons" documentTitle="Fanal, brouillons" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Brouillons' })).toBeInTheDocument();
    expect(document.title).toBe('Fanal, brouillons');
  });

  it('renders an empty heading without any prop', () => {
    render(<PlaceholderPage />);

    expect(screen.getByRole('heading', { level: 1 })).toBeEmptyDOMElement();
  });
});
