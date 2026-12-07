import { DocsContext, Source, Story, useOf } from '@storybook/addon-docs/blocks';
import { useContext } from 'react';

import { ComponentPage } from './ComponentPage';
import { useComponentDocgen } from './hooks/useComponentDocgen/useComponentDocgen';
import { SHEET_PATHS } from './sources';
import { readComponentDocs } from './utils/docsParameters';
import { buildComponentLinks } from './utils/links';
import { buildPropRows } from './utils/propRows';
import { splitComponentTitle } from './utils/title';

/**
 * The « Documentation » entry of each component of the kit (`parameters.docs.page` of
 * `.storybook/preview.tsx`): reads the stories of the component, their `parameters.docs` and the
 * properties that Storybook extracts from its types, and lays them out as the SbButtonDocs mockup
 * does. The first story is the main one; every story fills the « Variantes » grid.
 */
export function ComponentDocsPage() {
  const context = useContext(DocsContext);
  const { csfFile, preparedMeta } = useOf('meta', ['meta']);
  const stories = context.componentStoriesFromCSFFile(csfFile);
  const docs = readComponentDocs(preparedMeta.parameters.docs);
  const { breadcrumb, name } = splitComponentTitle(preparedMeta.title);
  const { argTypes: docgenArgTypes } = useComponentDocgen({ componentId: preparedMeta.id });
  // Storybook types the exports of the stories as `any`; the blocks take them as they are.
  const storyExports = stories.map(({ id, name, moduleExport }) => {
    const storyExport: unknown = moduleExport;
    return { id, name, storyExport };
  });
  const [primary] = storyExports;
  const storiesFile: unknown = preparedMeta.parameters.fileName;

  return (
    <ComponentPage
      breadcrumb={breadcrumb}
      name={name}
      description={docs.description}
      links={buildComponentLinks({
        storiesFile: typeof storiesFile === 'string' ? storiesFile : '',
        name,
        mockup: docs.mockup,
        sheetPaths: SHEET_PATHS,
      })}
      story={primary && <Story of={primary.storyExport} />}
      // Storybook computes the code of the story; the page shows its text in a block of its own.
      code={primary && <Source of={primary.storyExport} />}
      variants={storyExports.map(({ id, name: storyName, storyExport }) => ({
        id,
        name: storyName,
        story: <Story of={storyExport} />,
      }))}
      variantColumns={docs.variantColumns}
      usage={docs.usage}
      a11y={docs.a11y}
      propRows={buildPropRows({ docgenArgTypes, storyArgTypes: preparedMeta.argTypes })}
      tokens={docs.tokens}
    />
  );
}
