import {
  DEPENDENCY_FIELDS,
  PUBLISHED_FOLDER,
  REQUIRED_ROOT_FILES,
  TARBALL_ROOT,
  WORKSPACE_PROTOCOL,
} from '../constants.ts';
import type { PackageManifest } from '../types.ts';

/**
 * Lists the files that an `exports` field points to, at any depth of its subpaths and
 * conditions.
 *
 * @param exportsField - The `exports` field of a `package.json`, of any shape.
 * @returns The paths, as written (`./dist/index.js`); none for a missing or empty field.
 * @example listExportTargets({ '.': { types: './a.d.ts', default: './a.js' } })
 * // ['./a.d.ts', './a.js']
 */
export function listExportTargets(exportsField: unknown): string[] {
  if (typeof exportsField === 'string') {
    return [exportsField];
  }

  const isObject = typeof exportsField === 'object' && exportsField !== null;
  if (!isObject) {
    return [];
  }

  return Object.values(exportsField).flatMap(listExportTargets);
}

/**
 * Removes the `package/` folder that npm puts in front of every path of a tarball.
 *
 * @param file - A path listed by `tar -tzf`, such as `package/dist/index.js`.
 * @returns The path inside the package, such as `dist/index.js`.
 */
export function toPackagePath(file: string): string {
  return file.startsWith(TARBALL_ROOT) ? file.slice(TARBALL_ROOT.length) : file;
}

/**
 * Tells whether a file belongs in a published package: the build folder or one of the files
 * that npm always adds.
 *
 * @param file - A path inside the package, such as `dist/index.js`.
 * @returns `true` for the build and the required root files.
 */
function isPublishable(file: string): boolean {
  return file.startsWith(PUBLISHED_FOLDER) || REQUIRED_ROOT_FILES.includes(file);
}

/**
 * Lists the dependencies that still use the `workspace:` protocol, which only pnpm understands
 * inside the monorepo.
 *
 * @param manifest - The packed `package.json`.
 * @returns One `field: name@range` entry per such dependency.
 */
function findWorkspaceRanges(manifest: PackageManifest): string[] {
  return DEPENDENCY_FIELDS.flatMap((field) => {
    const dependencies: unknown = manifest[field];
    const isDependencyList = typeof dependencies === 'object' && dependencies !== null;
    if (!isDependencyList) {
      return [];
    }

    return Object.entries(dependencies)
      .filter((entry): entry is [string, string] => isWorkspaceRange(entry[1]))
      .map(([name, range]) => `${field}: ${name}@${range}`);
  });
}

/**
 * Tells whether a dependency range uses the `workspace:` protocol.
 *
 * @param range - The range, as read from the manifest: any JSON value.
 * @returns `true` for a string such as `workspace:^`.
 */
function isWorkspaceRange(range: unknown): boolean {
  return typeof range === 'string' && range.startsWith(WORKSPACE_PROTOCOL);
}

/** Parameters of {@link findTarballProblems}. */
export interface FindTarballProblemsParams {
  /** Paths listed by `tar -tzf`, with or without their `package/` folder. */
  files: readonly string[];
  /** The `package.json` of the tarball. */
  manifest: PackageManifest;
}

/**
 * Checks a packed tarball before it is published: the manifest can be published and points
 * only to files of the tarball, which holds the build, the license and the readme, and nothing
 * else, such as sources, tests or stories.
 *
 * @returns One sentence per problem; empty when the tarball can be published.
 * @example findTarballProblems({ files: ['package/package.json'], manifest: {} })
 * // ['No license field.', 'Missing file: LICENSE.', …]
 */
export function findTarballProblems({ files, manifest }: FindTarballProblemsParams): string[] {
  const packageFiles = files.map(toPackagePath);
  const problems: string[] = [];

  if (manifest.private === true) {
    problems.push('The package is private: npm refuses to publish it.');
  }

  const hasLicense = Boolean(manifest.license);
  if (!hasLicense) {
    problems.push('No license field.');
  }

  for (const required of REQUIRED_ROOT_FILES) {
    if (!packageFiles.includes(required)) {
      problems.push(`Missing file: ${required}.`);
    }
  }

  const exportTargets = listExportTargets(manifest.exports);
  if (exportTargets.length === 0) {
    problems.push('No exports field.');
  }

  for (const target of exportTargets) {
    const file = target.replace(/^\.\//, '');
    if (!packageFiles.includes(file)) {
      problems.push(`An export points to a file the tarball lacks: ${target}.`);
    }
  }

  for (const file of packageFiles.filter((packageFile) => !isPublishable(packageFile))) {
    problems.push(`Unexpected file: ${file}.`);
  }

  for (const range of findWorkspaceRanges(manifest)) {
    problems.push(`A dependency keeps the workspace protocol: ${range}.`);
  }

  return problems;
}
