import { PEELED_TAG_SUFFIX, REFUSAL_REASONS, STAGE_PLACEHOLDER_VERSION } from '../constants.ts';
import type { PublicationAction, SendingAction } from '../types.ts';

/** Parameters of {@link releaseTag}. */
interface ReleaseTagParams {
  /** Component of the package in `release-please-config.json`, such as `ui`. */
  component: string;
  /** Version of the release, such as `0.2.0`. */
  version: string;
}

/**
 * Names the git tag that release-please gives a release (`include-component-in-tag`).
 *
 * @returns The tag, such as `ui-v0.2.0`.
 * @example releaseTag({ component: 'ui', version: '0.2.0' }) // 'ui-v0.2.0'
 */
export function releaseTag({ component, version }: ReleaseTagParams): string {
  return `${component}-v${version}`;
}

/** Parameters of {@link parseTagCommit}. */
interface ParseTagCommitParams {
  /** Output of `git ls-remote --tags origin refs/tags/<tag> refs/tags/<tag>^{}`. */
  output: string;
  /** Name of the tag, such as `ui-v0.2.0`. */
  tag: string;
}

/**
 * Finds the commit of a tag in the output of `git ls-remote`. An annotated tag has a line of its
 * own object and a peeled line (`^{}`) of its commit; a lightweight tag, the kind release-please
 * makes, has only the line of its commit.
 *
 * @returns The SHA of the commit; `undefined` when the remote has no such tag.
 * @example
 * parseTagCommit({ output: 'abc123\trefs/tags/ui-v0.2.0\n', tag: 'ui-v0.2.0' }); // 'abc123'
 */
export function parseTagCommit({ output, tag }: ParseTagCommitParams): string | undefined {
  const tagRef = `refs/tags/${tag}`;
  const shaByRef = new Map(
    output
      .split('\n')
      .map((line) => line.trim().split(/\s+/))
      .filter((fields): fields is [string, string] => fields.length === 2)
      .map(([sha, ref]) => [ref, sha] as const),
  );
  return shaByRef.get(`${tagRef}${PEELED_TAG_SUFFIX}`) ?? shaByRef.get(tagRef);
}

/** Parameters of {@link decidePublication}. */
interface DecidePublicationParams {
  /** Version of the tarball, such as `0.2.0`. */
  version: string;
  /**
   * Commit of the tag that release-please gave that version; `undefined` when there is none,
   * since only a release is published.
   */
  releaseCommit: string | undefined;
  /** Commit the tarball was packed from, the one of the checkout. */
  checkoutCommit: string;
  /** Versions of the package on npm; empty when npm does not know the package. */
  registryVersions: readonly string[];
}

/**
 * Decides what the publication does with a tarball. Only the code of the release commit is
 * sent. The first version of a package is staged, for a maintainer to approve with 2FA; since
 * npm only lets a package that exists trust the workflow, the job, which has no token, can no
 * longer send it (see {@link REFUSAL_REASONS}). The next ones are published at once.
 *
 * @returns The action, see {@link PublicationAction}.
 * @example
 * decidePublication({
 *   version: '0.2.0',
 *   releaseCommit: 'abc',
 *   checkoutCommit: 'abc',
 *   registryVersions: [],
 * }); // 'stage'
 */
export function decidePublication({
  version,
  releaseCommit,
  checkoutCommit,
  registryVersions,
}: DecidePublicationParams): PublicationAction {
  if (releaseCommit === undefined) {
    return 'skip-unreleased';
  }
  if (registryVersions.includes(version)) {
    return 'skip-published';
  }
  if (releaseCommit !== checkoutCommit) {
    return 'refuse-other-commit';
  }
  const hasRelease = registryVersions.some((known) => known !== STAGE_PLACEHOLDER_VERSION);
  return hasRelease ? 'publish' : 'stage';
}

/**
 * Tells whether every package is public on npm at the version of its tarball, once the
 * publication took its actions.
 *
 * @param actions - Action taken for each package.
 * @returns `true` when each one was already published or has just been; `false` for none.
 */
export function areAllPublic(actions: readonly PublicationAction[]): boolean {
  const isPublic = (action: PublicationAction): boolean =>
    action === 'skip-published' || action === 'publish';
  return actions.length > 0 && actions.every(isPublic);
}

/** Parameters of {@link publicationRefusalMessage}. */
interface PublicationRefusalMessageParams {
  /** What npm refused to do with the tarball. */
  action: SendingAction;
  /** Name of the package, such as `@fanal/ui`. */
  name: string;
  /** Version of the tarball, such as `0.3.0`. */
  version: string;
}

/**
 * Explains a version that npm refused to stage or publish, and where to look. The job has no
 * token: a refusal points to the trusted publisher of the package.
 *
 * @returns The message, which names the package, its version and the section of `docs/ci.md`.
 * @example
 * publicationRefusalMessage({ action: 'publish', name: '@fanal/ui', version: '0.3.0' });
 * // 'npm refused to publish @fanal/ui@0.3.0. The trusted publisher of the package is missing…'
 */
export function publicationRefusalMessage({
  action,
  name,
  version,
}: PublicationRefusalMessageParams): string {
  return `npm refused to ${action} ${name}@${version}. ${REFUSAL_REASONS[action]}`;
}
