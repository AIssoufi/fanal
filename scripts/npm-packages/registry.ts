import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  FULL_METADATA_ACCEPT,
  INSTALL_METADATA_ACCEPT,
  PUBLISHED_PACKAGES,
  REGISTRY_NOT_FOUND_STATUS,
  REGISTRY_REQUEST_TIMEOUT_MS,
  REGISTRY_SERVER_ERROR_STATUS,
  REGISTRY_TOO_MANY_REQUESTS_STATUS,
  REPOSITORY_ROOT,
} from './constants.ts';
import type { PackageManifest } from './types.ts';
import { parseRegistryVersions, readSingleViewResult, registryPackageUrl } from './utils/npm.ts';
import { hasProvenance } from './utils/provenance.ts';
import { RegistryUnavailableError } from './utils/registryWait.ts';

/** Parameters of {@link fetchRegistryVersions}. */
interface FetchRegistryVersionsParams {
  /** Name of the package, such as `@fanal/ui`. */
  name: string;
  /** `Accept` header, which chooses the short or the full metadata. */
  accept: string;
}

/**
 * Reads the versions of a package on the npm registry.
 *
 * @returns Its versions; empty when npm does not know the package.
 * @throws {RegistryUnavailableError} When the registry cannot answer for now: a network failure,
 *   no answer in time, too many requests or a failure of its own.
 * @throws {Error} When the registry answers with another error, or without versions.
 */
export async function fetchRegistryVersions({
  name,
  accept,
}: FetchRegistryVersionsParams): Promise<string[]> {
  let response: Response;
  let body: string;
  try {
    response = await fetch(registryPackageUrl(name), {
      headers: { accept },
      signal: AbortSignal.timeout(REGISTRY_REQUEST_TIMEOUT_MS),
    });
    body = await response.text();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new RegistryUnavailableError(`The npm registry did not answer for ${name}: ${reason}`);
  }

  const { status } = response;
  if (status === REGISTRY_NOT_FOUND_STATUS) {
    return [];
  }
  if (!response.ok) {
    const message = `The npm registry answered ${String(status)} for ${name}.`;
    const isTemporary =
      status === REGISTRY_TOO_MANY_REQUESTS_STATUS || status >= REGISTRY_SERVER_ERROR_STATUS;
    throw isTemporary ? new RegistryUnavailableError(message) : new Error(message);
  }
  return parseRegistryVersions(JSON.parse(body));
}

/**
 * Lists the versions of a package that every npm command sees. The registry caches the short
 * metadata (`npm install`) and the full one (`npm view`) apart, so one can show a new version
 * minutes before the other.
 *
 * @param name - Name of the package, such as `@fanal/ui`.
 * @returns The versions that both metadata list.
 * @throws {Error} As {@link fetchRegistryVersions} does.
 */
export async function fetchVisibleVersions(name: string): Promise<string[]> {
  const [installVersions, fullVersions] = await Promise.all([
    fetchRegistryVersions({ name, accept: INSTALL_METADATA_ACCEPT }),
    fetchRegistryVersions({ name, accept: FULL_METADATA_ACCEPT }),
  ]);
  return installVersions.filter((version) => fullVersions.includes(version));
}

/**
 * Reads the version of each published package in its `package.json`: the one its last release
 * gave it, that a publication sends to npm.
 *
 * @returns The version of each package, by package name.
 * @throws {Error} When a `package.json` has no version.
 */
export function readPackageVersions(): Record<string, string> {
  return Object.fromEntries(
    PUBLISHED_PACKAGES.map((pkg) => {
      const manifestPath = join(REPOSITORY_ROOT, pkg.folder, 'package.json');
      const { version } = JSON.parse(readFileSync(manifestPath, 'utf8')) as PackageManifest;
      if (version === undefined) {
        throw new Error(`${pkg.folder}/package.json has no version.`);
      }
      return [pkg.name, version];
    }),
  );
}

/**
 * Lists the published versions that lack a provenance attestation on the registry.
 *
 * @param versions - Version of each package, by package name.
 * @returns One sentence per version without provenance; empty when every one has it.
 * @throws {Error} When npm cannot read a version from the registry.
 */
export function findVersionsWithoutProvenance(versions: Record<string, string>): string[] {
  return Object.entries(versions)
    .filter(([name, version]) => {
      const output = execFileSync('npm', ['view', `${name}@${version}`, 'dist', '--json'], {
        encoding: 'utf8',
      }).trim();
      // npm prints nothing for a version that the registry does not know.
      const dist = output === '' ? undefined : readSingleViewResult(JSON.parse(output));
      return !hasProvenance(dist);
    })
    .map(([name, version]) => `${name}@${version} has no provenance attestation on npm.`);
}
