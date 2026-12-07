import { DocsContext, useOf } from '@storybook/addon-docs/blocks';
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import type { ContextType } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ComponentDocsPage } from './ComponentDocsPage';
import { useComponentDocgen } from './hooks/useComponentDocgen/useComponentDocgen';

/** A module export of a story, as the fake blocks read it. */
interface FakeExport {
  label: string;
}

vi.mock('@storybook/addon-docs/blocks', async () => {
  const { createContext } = await import('react');
  return {
    DocsContext: createContext(null),
    useOf: vi.fn(),
    Story: ({ of }: { of: FakeExport }) => <span data-testid="story">{of.label}</span>,
    Source: ({ of }: { of: FakeExport }) => <pre>{`code ${of.label}`}</pre>,
  };
});

vi.mock('./hooks/useComponentDocgen/useComponentDocgen', () => ({
  useComponentDocgen: vi.fn(() => ({ argTypes: undefined, isLoading: true })),
}));

/** The meta of the stories of Button, as Storybook prepares it. */
const BUTTON_META = {
  id: 'composants-actions-button',
  title: 'Composants/Actions/Button',
  parameters: {
    fileName: './src/components/Button/Button.stories.tsx',
    docs: {
      description: { component: 'Déclenche une action.' },
      usage: { do: ['Une seule action principale par écran.'] },
      a11y: ['Élément `button` natif.'],
      tokens: ['accent'],
      mockup: 'Main.dc.html',
    },
  },
  argTypes: { isLoading: { description: 'Action en cours' } },
};

/** Two stories of Button. */
const BUTTON_STORIES = [
  { id: 'composants-actions-button--primary', name: 'Principal', moduleExport: { label: 'P' } },
  { id: 'composants-actions-button--ghost', name: 'Discret', moduleExport: { label: 'D' } },
];

/**
 * Renders the page in a fake docs context of Storybook.
 *
 * @param meta The prepared meta that `useOf` gives.
 * @param stories The stories of the file.
 * @returns The rendered page.
 */
function renderPage(meta: object, stories: readonly object[]) {
  vi.mocked(useOf).mockReturnValue({ csfFile: {}, preparedMeta: meta } as ReturnType<typeof useOf>);
  const context = { componentStoriesFromCSFFile: () => stories } as unknown as ContextType<
    typeof DocsContext
  >;
  return render(
    <DocsContext.Provider value={context}>
      <ComponentDocsPage />
    </DocsContext.Provider>,
  );
}

afterEach(() => {
  vi.mocked(useOf).mockReset();
});

describe('ComponentDocsPage', () => {
  it('lays out the stories and the docs parameters of the component', async () => {
    vi.mocked(useComponentDocgen).mockReturnValue({
      argTypes: { isLoading: { table: { type: { summary: 'boolean' } } } },
      isLoading: false,
    });

    renderPage(BUTTON_META, BUTTON_STORIES);

    expect(screen.getByText('Composants / Actions')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Button' })).toBeInTheDocument();
    expect(screen.getByText('Déclenche une action.')).toBeInTheDocument();
    expect(screen.getAllByRole('link').map(({ textContent }) => textContent)).toEqual([
      'Code source',
      'Maquette',
      'Fiche du design system',
    ]);
    expect(screen.getAllByTestId('story').map(({ textContent }) => textContent)).toEqual([
      'P',
      'P',
      'D',
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'Afficher le code' }));
    expect(screen.getByText('code P', { ignore: 'script, style, [hidden] *' })).toBeVisible();
    expect(screen.getByText('Discret')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'boolean' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Action en cours' })).toBeInTheDocument();
    expect(useComponentDocgen).toHaveBeenCalledWith({ componentId: 'composants-actions-button' });
  });

  it('shows the head alone for a component without stories nor docs', () => {
    vi.mocked(useComponentDocgen).mockReturnValue({ argTypes: undefined, isLoading: false });

    renderPage({ id: 'composants-x', title: 'Composants/X', parameters: {}, argTypes: {} }, []);

    expect(screen.getByRole('heading', { level: 1, name: 'X' })).toBeInTheDocument();
    expect(screen.queryByTestId('story')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('heading', { level: 2 })).toBeNull();
  });
});
