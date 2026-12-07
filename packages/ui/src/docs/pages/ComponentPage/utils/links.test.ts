import { describe, expect, it } from 'vitest';

import { buildComponentLinks, toComponentSourcePath, toRepositoryPath, toSheetPath } from './links';

/** Address of the files of the repository on GitHub. */
const FILES = 'https://github.com/AIssoufi/fanal/blob/main/';

describe('toComponentSourcePath', () => {
  it('turns the file of the stories into the file of the component', () => {
    expect(toComponentSourcePath('./src/components/Button/Button.stories.tsx')).toBe(
      'packages/ui/src/components/Button/Button.tsx',
    );
  });

  it('gives an empty path for any other file', () => {
    expect(toComponentSourcePath('')).toBe('');
    expect(toComponentSourcePath('./src/docs/pages/WelcomePage/WelcomePage.mdx')).toBe('');
    expect(toComponentSourcePath('src/components/Button/Button.stories.tsx')).toBe('');
    expect(toComponentSourcePath('./src/components/Button/Button.stories.ts')).toBe('');
  });
});

describe('toSheetPath', () => {
  it('builds the path of the sheet of a component', () => {
    expect(toSheetPath('Button')).toBe('docs/design-system/components/Button/README.md');
  });

  it('gives an empty path for a name that cannot name a folder', () => {
    expect(toSheetPath('')).toBe('');
    expect(toSheetPath('../Button')).toBe('');
    expect(toSheetPath('Text Field')).toBe('');
  });
});

describe('buildComponentLinks', () => {
  it('links the code, the mockup and the sheet of the component', () => {
    expect(
      buildComponentLinks({
        storiesFile: './src/components/Button/Button.stories.tsx',
        name: 'Button',
        mockup: 'Main.dc.html',
        sheetPaths: [
          'docs/design-system/components/Button/README.md',
          'docs/design-system/components/Card/README.md',
        ],
      }),
    ).toEqual([
      { label: 'Code source', href: `${FILES}packages/ui/src/components/Button/Button.tsx` },
      { label: 'Maquette', href: `${FILES}docs/maquettes/Main.dc.html` },
      {
        label: 'Fiche du design system',
        href: `${FILES}docs/design-system/components/Button/README.md`,
      },
    ]);
  });

  it('leaves out the sheet that the repository does not hold', () => {
    const links = buildComponentLinks({
      storiesFile: './src/components/Toast/Toast.stories.tsx',
      name: 'Toast',
      mockup: 'SystemFeedback.dc.html',
      sheetPaths: ['docs/design-system/components/Button/README.md'],
    });

    expect(links.map(({ label }) => label)).toEqual(['Code source', 'Maquette']);
  });

  it('leaves out a mockup that is not a file of docs/maquettes', () => {
    for (const mockup of ['', 'Main.html', '../README.md', 'https://example.com/Main.dc.html']) {
      const links = buildComponentLinks({
        storiesFile: './src/components/Button/Button.stories.tsx',
        mockup,
      });
      expect(links.map(({ label }) => label)).toEqual(['Code source']);
    }
  });

  it('gives no link without anything to link', () => {
    expect(buildComponentLinks({})).toEqual([]);
  });
});

describe('toRepositoryPath', () => {
  it('drops the parent folders at the start of the path', () => {
    expect(toRepositoryPath('../../../../../../docs/design-system/components/Card/README.md')).toBe(
      'docs/design-system/components/Card/README.md',
    );
  });

  it('keeps a path without parent folders, and those in the middle', () => {
    expect(toRepositoryPath('docs/maquettes/Main.dc.html')).toBe('docs/maquettes/Main.dc.html');
    expect(toRepositoryPath('../docs/../README.md')).toBe('docs/../README.md');
    expect(toRepositoryPath('')).toBe('');
  });
});
