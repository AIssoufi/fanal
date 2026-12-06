import { render, screen } from '@testing-library/react';
import { convert, ThemeProvider, themes } from 'storybook/theming/emotion';
import { describe, expect, it } from 'vitest';

import { ApplicationLink } from './ApplicationLink';

describe('ApplicationLink', () => {
  it('links to the app online, in a new tab', () => {
    render(
      <ThemeProvider theme={convert(themes.dark)}>
        <ApplicationLink />
      </ThemeProvider>,
    );

    const link = screen.getByRole('link', { name: 'Application' });
    expect(link).toHaveAttribute('href', 'https://fanal.issoufi.fr');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
  });
});
