import { MIN_STAGE_NPM_VERSION, NPM_REGISTRY_URL, VERSION_PATTERN } from '../constants.ts';
import { isRecord } from './records.ts';

/**
 * Tells whether a version of the npm CLI has `npm stage publish` and `npm trust`.
 *
 * @param version - Output of `npm --version`, such as `12.2.3`.
 * @returns `true` from 11.15.0 on; `false` before or for an unreadable version.
 * @example supportsStagedPublishing('11.15.0') // true
 */
export function supportsStagedPublishing(version: string): boolean {
  const match = VERSION_PATTERN.exec(version.trim());
  if (match === null) {
    return false;
  }
  const [minMajor, minMinor] = MIN_STAGE_NPM_VERSION;
  const major = Number(match[1]);
  const minor = Number(match[2]);
  return major > minMajor || (major === minMajor && minor >= minMinor);
}

/**
 * Builds the address of the metadata of a package on the npm registry. As npm does, the slash
 * of a scoped name is encoded, its `@` is not.
 *
 * @param name - Name of the package, such as `@fanal/ui`.
 * @returns The address, such as `https://registry.npmjs.org/@fanal%2fui`.
 */
export function registryPackageUrl(name: string): string {
  return `${NPM_REGISTRY_URL}${name.replace('/', '%2f')}`;
}

/**
 * Lists the versions of a package from its metadata on the registry.
 *
 * @param metadata - Parsed answer of the registry for the package.
 * @returns The versions, in the order of the registry; empty for a package without any.
 * @throws {Error} When the answer has no `versions` object: deciding a publication on it could
 *   stage a package that npm already has.
 * @example parseRegistryVersions({ versions: { '0.2.0': {} } }) // ['0.2.0']
 */
export function parseRegistryVersions(metadata: unknown): string[] {
  const versions = isRecord(metadata) ? metadata.versions : undefined;
  if (!isRecord(versions)) {
    throw new Error('The registry answered without the versions of the package.');
  }
  return Object.keys(versions);
}

/**
 * Takes the result of `npm view <name>@<version> <field> --json` for one version: npm 11 and
 * later print it inside an array, older versions print it alone.
 *
 * @param output - Parsed output of the command.
 * @returns The field of the version; `undefined` for an array of no result or of several.
 * @example readSingleViewResult([{ tarball: 'x' }]) // { tarball: 'x' }
 */
export function readSingleViewResult(output: unknown): unknown {
  if (!Array.isArray(output)) {
    return output;
  }
  const isSingleResult = output.length === 1;
  return isSingleResult ? (output[0] as unknown) : undefined;
}
