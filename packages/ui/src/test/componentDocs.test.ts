import { existsSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import tokenSource from '../../../../docs/design-system/tokens.json';
import { REPOSITORY_FILE_URL } from '../docs/constants';
import { SHEET_PATHS } from '../docs/pages/ComponentPage/sources';
import { readComponentDocs } from '../docs/pages/ComponentPage/utils/docsParameters';
import { buildComponentLinks, toSheetPath } from '../docs/pages/ComponentPage/utils/links';

/** What the contract reads of the meta of a file of stories. */
interface StoriesMeta {
  /** Title in the sidebar, such as `Composants/Actions/Button`. */
  title?: string;
  /** Tags of the stories; `autodocs` gives the component its « Documentation » entry. */
  tags?: readonly string[];
  /** Parameters of the stories, `docs` included. */
  parameters?: { docs?: unknown };
  /** ArgTypes of the stories, with the French description of each property. */
  argTypes?: Readonly<Record<string, { description?: unknown } | undefined>>;
}

/** A module of stories, with its meta as default export. */
interface StoriesModule {
  /** The meta of the stories. */
  default: StoriesMeta;
}

/** Group of the sidebar that holds the components, which each have a page. */
const COMPONENTS_GROUP = 'Composants/';

/** Root of the repository, which the links of the pages start from. */
const REPOSITORY_FOLDER = join(import.meta.dirname, '../../../..');

/** Folder of the components. */
const COMPONENTS_FOLDER = join(import.meta.dirname, '../components');

/** File of the stories of a component, such as `../components/Button/Button.stories.tsx`. */
const STORIES_FILE_PATTERN = /^\.\.\/components\/(\w+)\/\1\.stories\.tsx$/;

/** Every token name of `tokens.json`, whatever its group. */
const TOKEN_NAMES = new Set(
  [
    tokenSource.color.tokens,
    tokenSource.spacing.tokens,
    tokenSource.radius.tokens,
    tokenSource.shadow.tokens,
    tokenSource.motion.tokens,
    tokenSource.size.tokens,
  ].flatMap((tokens) => tokens.map(({ name }) => name)),
);

const storiesModules = import.meta.glob<StoriesModule>('../components/*/*.stories.tsx', {
  eager: true,
});

/** The components of the kit, with their name and the meta of their stories. */
const components = Object.entries(storiesModules)
  .filter(([, storiesModule]) => storiesModule.default.title?.startsWith(COMPONENTS_GROUP))
  .map(([file, storiesModule]) => ({
    name: STORIES_FILE_PATTERN.exec(file)?.[1] ?? file,
    meta: storiesModule.default,
  }));

/**
 * Lists the properties that a component declares itself, those that Storybook extracts from its
 * types: the properties of its first parameter declared outside `node_modules`, so the attributes
 * of the native element it spreads are left out.
 *
 * @param name Name of the component, which names its folder and its file.
 * @returns The names of its properties.
 */
function listOwnProps(name: string): string[] {
  const componentFile = join(COMPONENTS_FOLDER, name, `${name}.tsx`);
  const program = ts.createProgram([componentFile], {
    jsx: ts.JsxEmit.ReactJSX,
    strict: true,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
  });
  const checker = program.getTypeChecker();
  const sourceFile = program.getSourceFile(componentFile);
  const component = sourceFile?.statements.find(
    (statement): statement is ts.FunctionDeclaration =>
      ts.isFunctionDeclaration(statement) && statement.name?.text === name,
  );
  const [props] = component?.parameters ?? [];
  if (props === undefined) {
    return [];
  }
  return checker
    .getTypeAtLocation(props)
    .getProperties()
    .filter((property) => {
      const declarations = property.getDeclarations() ?? [];
      return declarations.some(
        (declaration) => !declaration.getSourceFile().fileName.includes('/node_modules/'),
      );
    })
    .map((property) => property.getName());
}

describe('pages of the components', () => {
  it('finds the 19 components of the kit', () => {
    expect(components).toHaveLength(19);
  });

  it('has a component for each sheet of the design system', () => {
    const componentSheets = components.map(({ name }) => toSheetPath(name));

    expect(SHEET_PATHS.length).toBeGreaterThan(0);
    expect(SHEET_PATHS.filter((sheet) => !componentSheets.includes(sheet))).toEqual([]);
  });

  describe.each(components)('$name', ({ name, meta }) => {
    const docs = readComponentDocs(meta.parameters?.docs);

    it('has its « Documentation » entry', () => {
      expect(meta.tags).toContain('autodocs');
    });

    it('has a description, advice and accessibility lines', () => {
      expect(docs.description).not.toBe('');
      expect(docs.usage.do.length + docs.usage.dont.length).toBeGreaterThan(0);
      expect(docs.a11y.length).toBeGreaterThan(0);
    });

    it('links its code, and its sheet when it has one, to files that exist', () => {
      const linkedFiles = buildComponentLinks({
        // The path that Storybook gives, from the folder of the kit.
        storiesFile: `./src/components/${name}/${name}.stories.tsx`,
        name,
        sheetPaths: SHEET_PATHS,
      }).map(({ href }) => href.replace(REPOSITORY_FILE_URL, ''));
      const sheetFile = toSheetPath(name);
      const hasSheet = existsSync(join(REPOSITORY_FOLDER, sheetFile));

      expect(linkedFiles).toEqual([
        `packages/ui/src/components/${name}/${name}.tsx`,
        ...(hasSheet ? [sheetFile] : []),
      ]);
      expect(linkedFiles.filter((file) => !existsSync(join(REPOSITORY_FOLDER, file)))).toEqual([]);
    });

    it('lists tokens of tokens.json only', () => {
      expect(docs.tokens.filter((token) => !TOKEN_NAMES.has(token))).toEqual([]);
    });

    it('describes each of its properties in French', () => {
      const ownProps = listOwnProps(name);
      const undescribed = ownProps.filter((prop) => {
        const description = meta.argTypes?.[prop]?.description;
        return typeof description !== 'string' || description.trim() === '';
      });

      expect(ownProps.length).toBeGreaterThan(0);
      expect(undescribed).toEqual([]);
    });
  });
});
