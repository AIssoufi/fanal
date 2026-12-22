import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  PUBLISH_FLAGS,
  PUBLISHED_PACKAGES,
  REFUSAL_REASONS,
  REPOSITORY_ROOT,
} from '../constants.ts';
import type { PublicationAction, SendingAction } from '../types.ts';
import {
  areAllPublic,
  decidePublication,
  parseTagCommit,
  publicationRefusalMessage,
  releaseTag,
} from './publication.ts';

/** Configuration of release-please, which names the components and their tags. */
const RELEASE_PLEASE_CONFIG = JSON.parse(
  readFileSync(join(REPOSITORY_ROOT, 'release-please-config.json'), 'utf8'),
) as {
  'include-component-in-tag'?: boolean;
  packages: Record<string, { component?: string }>;
};

describe('releaseTag', () => {
  it('names the tag of a release, component first', () => {
    expect(releaseTag({ component: 'ui', version: '0.2.0' })).toBe('ui-v0.2.0');
  });

  it('keeps a prerelease version whole', () => {
    expect(releaseTag({ component: 'tokens', version: '1.0.0-rc.1' })).toBe('tokens-v1.0.0-rc.1');
  });

  it('matches the components that release-please tags', () => {
    expect(RELEASE_PLEASE_CONFIG['include-component-in-tag']).toBe(true);
    for (const pkg of PUBLISHED_PACKAGES) {
      expect(RELEASE_PLEASE_CONFIG.packages[pkg.folder]?.component).toBe(pkg.component);
    }
  });
});

/** Commit of the release in the tests. */
const RELEASE_COMMIT = '3ecde27a11e51a0f07cb1c1b6fdbe0c3c4e5f6a7';

/** Another commit, such as a later one of `main`. */
const OTHER_COMMIT = 'a11e51ad4c8e2f3b9d0a1b2c3d4e5f6a7b8c9d0e';

describe('parseTagCommit', () => {
  it('reads the commit of a lightweight tag', () => {
    const output = `${RELEASE_COMMIT}\trefs/tags/ui-v0.2.0\n`;

    expect(parseTagCommit({ output, tag: 'ui-v0.2.0' })).toBe(RELEASE_COMMIT);
  });

  it('reads the peeled commit of an annotated tag, not the tag object', () => {
    const output = [
      `${OTHER_COMMIT}\trefs/tags/ui-v0.2.0`,
      `${RELEASE_COMMIT}\trefs/tags/ui-v0.2.0^{}`,
    ].join('\n');

    expect(parseTagCommit({ output, tag: 'ui-v0.2.0' })).toBe(RELEASE_COMMIT);
  });

  it('ignores the other tags of the output', () => {
    const output = [
      `${OTHER_COMMIT}\trefs/tags/ui-v0.2.0-rc.1`,
      `${RELEASE_COMMIT}\trefs/tags/ui-v0.2.0`,
    ].join('\n');

    expect(parseTagCommit({ output, tag: 'ui-v0.2.0' })).toBe(RELEASE_COMMIT);
  });

  it('accepts Windows line ends and blank lines', () => {
    const output = `\r\n${RELEASE_COMMIT}\trefs/tags/ui-v0.2.0\r\n\r\n`;

    expect(parseTagCommit({ output, tag: 'ui-v0.2.0' })).toBe(RELEASE_COMMIT);
  });

  it.each([
    ['an empty output', ''],
    ['another tag only', `${RELEASE_COMMIT}\trefs/tags/tokens-v0.2.0\n`],
    ['a branch of the same name', `${RELEASE_COMMIT}\trefs/heads/ui-v0.2.0\n`],
    ['a line without its ref', `${RELEASE_COMMIT}\n`],
  ])('finds no tag in %s', (_label, output) => {
    expect(parseTagCommit({ output, tag: 'ui-v0.2.0' })).toBeUndefined();
  });
});

/** A release of `@fanal/ui` packed from its own commit, before npm knows the package. */
const FIRST_RELEASE = {
  version: '0.2.0',
  releaseCommit: RELEASE_COMMIT,
  checkoutCommit: RELEASE_COMMIT,
  registryVersions: [],
};

describe('decidePublication', () => {
  it('stages the first version of a package that npm does not know', () => {
    expect(decidePublication(FIRST_RELEASE)).toBe('stage');
  });

  it('stages the first version when npm only holds the placeholder of a staged one', () => {
    expect(decidePublication({ ...FIRST_RELEASE, registryVersions: ['0.0.0-stage'] })).toBe(
      'stage',
    );
  });

  it('publishes a later version at once', () => {
    const release = {
      ...FIRST_RELEASE,
      version: '0.3.0',
      registryVersions: ['0.0.0-stage', '0.2.0'],
    };

    expect(decidePublication(release)).toBe('publish');
  });

  it('skips a version that npm already has', () => {
    expect(
      decidePublication({ ...FIRST_RELEASE, registryVersions: ['0.0.0-stage', '0.2.0'] }),
    ).toBe('skip-published');
  });

  it('skips a published version from any commit, so a later run can check it', () => {
    const release = { ...FIRST_RELEASE, checkoutCommit: OTHER_COMMIT, registryVersions: ['0.2.0'] };

    expect(decidePublication(release)).toBe('skip-published');
  });

  it('skips a version that release-please never tagged, even unknown to npm', () => {
    expect(
      decidePublication({ ...FIRST_RELEASE, version: '0.1.0', releaseCommit: undefined }),
    ).toBe('skip-unreleased');
  });

  it('skips an untagged version before looking at npm', () => {
    const release = { ...FIRST_RELEASE, releaseCommit: undefined, registryVersions: ['0.2.0'] };

    expect(decidePublication(release)).toBe('skip-unreleased');
  });

  it('refuses to send a release packed from another commit than its own', () => {
    expect(decidePublication({ ...FIRST_RELEASE, checkoutCommit: OTHER_COMMIT })).toBe(
      'refuse-other-commit',
    );
  });

  it('compares versions exactly', () => {
    expect(decidePublication({ ...FIRST_RELEASE, registryVersions: ['0.2.0-rc.1'] })).toBe(
      'publish',
    );
  });
});

describe('areAllPublic', () => {
  it.each<[readonly PublicationAction[], boolean]>([
    [['publish', 'publish'], true],
    [['skip-published', 'publish'], true],
    [['skip-published', 'skip-published'], true],
    [['stage', 'stage'], false],
    [['skip-published', 'stage'], false],
    [['publish', 'skip-unreleased'], false],
    [['skip-published', 'refuse-other-commit'], false],
    [[], false],
  ])('reads %j as %s', (actions, expected) => {
    expect(areAllPublic(actions)).toBe(expected);
  });
});

/** Lines of `docs/ci.md`, whose sections the refusal messages point to. */
const CI_DOC_LINES = readFileSync(join(REPOSITORY_ROOT, 'docs/ci.md'), 'utf8').split('\n');

/** Where a refusal message points to in `docs/ci.md`: the title of a section. */
const CI_DOC_SECTION_PATTERN = /docs\/ci\.md, "([^"]+)"/;

/** Asks for an npm token, by its secret or as a word. */
const TOKEN_REQUEST_PATTERN = /NPM_TOKEN|\btoken\b/i;

describe('publicationRefusalMessage', () => {
  it('points a refused publication to a version still processed, or the trusted publisher', () => {
    expect(
      publicationRefusalMessage({ action: 'publish', name: '@fanal/ui', version: '0.3.0' }),
    ).toBe(
      'npm refused to publish @fanal/ui@0.3.0. Either an earlier run already sent this version ' +
        'and npm still processes it: once npm view shows it, run the job again. Or the trusted ' +
        'publisher of the package is missing, or expired since no publication used it within 2 ' +
        'days of its creation. See docs/ci.md, "Next releases".',
    );
  });

  it('says that the job cannot stage the first version of a new package', () => {
    const message = publicationRefusalMessage({
      action: 'stage',
      name: '@fanal/icons',
      version: '0.1.0',
    });

    expect(message).toMatch(/^npm refused to stage @fanal\/icons@0\.1\.0\. /);
    expect(message).toContain('cannot publish the first version of a new package');
    expect(message).toContain('docs/ci.md, "First publication"');
  });

  it('keeps a prerelease version whole', () => {
    expect(
      publicationRefusalMessage({
        action: 'publish',
        name: '@fanal/tokens',
        version: '1.0.0-rc.1',
      }),
    ).toMatch(/^npm refused to publish @fanal\/tokens@1\.0\.0-rc\.1\. /);
  });

  it.each<SendingAction>(['stage', 'publish'])(
    'asks for no npm token on a refused %s',
    (action) => {
      const message = publicationRefusalMessage({ action, name: '@fanal/ui', version: '0.3.0' });

      expect(message).not.toMatch(TOKEN_REQUEST_PATTERN);
    },
  );

  it.each(Object.entries(REFUSAL_REASONS))(
    'points a refused %s to a section that docs/ci.md has',
    (_action, reason) => {
      const section = CI_DOC_SECTION_PATTERN.exec(reason)?.[1];

      expect(section).toBeDefined();
      expect(CI_DOC_LINES).toContain(`### ${section ?? ''}`);
    },
  );
});

/**
 * Code of the release workflow, without its comment lines: a comment may tell the story of the
 * token, the code may not read it.
 */
const RELEASE_WORKFLOW_CODE = readFileSync(
  join(REPOSITORY_ROOT, '.github/workflows/release-please.yml'),
  'utf8',
)
  .split('\n')
  .filter((line) => !line.trimStart().startsWith('#'))
  .join('\n');

describe('release workflow', () => {
  it.each(['NPM_TOKEN', '_authToken', 'NODE_AUTH_TOKEN'])(
    'publishes on npm without a token: never reads %s',
    (name) => {
      expect(RELEASE_WORKFLOW_CODE).not.toContain(name);
    },
  );

  it('lets the npm job sign in through the trusted publishing of npm (OIDC)', () => {
    expect(RELEASE_WORKFLOW_CODE).toMatch(/^ {6}id-token: write$/m);
  });

  it('publishes with a provenance attestation', () => {
    expect(PUBLISH_FLAGS).toContain('--provenance');
  });
});
