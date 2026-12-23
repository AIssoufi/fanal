/** Fields of a packed `package.json` that the check reads; every one may be missing. */
export interface PackageManifest {
  /** Name of the package, such as `@fanal/ui`. */
  name?: string;
  /** Version of the package, such as `0.1.0`. */
  version?: string;
  /** `true` when npm must refuse to publish the package. */
  private?: boolean;
  /**
   * License of the package: `SEE LICENSE IN LICENSE`, the form of npm for a license without an
   * SPDX identifier, such as PolyForm Strict.
   */
  license?: string;
  /** Entry points of the package: a path, or an object of subpaths and conditions. */
  exports?: unknown;
  /** Packages installed with this one. */
  dependencies?: Record<string, string>;
  /** Packages that the app must install itself. */
  peerDependencies?: Record<string, string>;
  /** Packages installed with this one when their platform allows it. */
  optionalDependencies?: Record<string, string>;
}

/** A package of the monorepo published on npm. */
export interface PublishedPackage {
  /** Name of the package, such as `@fanal/ui`. */
  name: string;
  /** Folder of the package, from the root of the repository. */
  folder: string;
  /**
   * Component of the package in `release-please-config.json`, such as `ui`: its releases are
   * tagged `<component>-v<version>`.
   */
  component: string;
}

/**
 * What the publication does with a tarball:
 * - `skip-unreleased`: release-please has not tagged its version, which is no release;
 * - `skip-published`: npm already has its version;
 * - `refuse-other-commit`: its version waits for publication, but the checkout is not the
 *   commit of the release, whose code alone may be sent;
 * - `stage`: first version of the package, staged for the approval of a maintainer (2FA);
 * - `publish`: a later version, published at once.
 */
export type PublicationAction =
  'skip-unreleased' | 'skip-published' | 'refuse-other-commit' | 'stage' | 'publish';

/** An action that sends a tarball to npm. */
export type SendingAction = Extract<PublicationAction, 'stage' | 'publish'>;

/** Where the check takes the packages it installs. */
export type PackageSource = 'tarballs' | 'registry';

/** Options of `pnpm packages:check`. */
export interface CheckOptions {
  /**
   * `tarballs` packs the packages of the repository; `registry` installs from npm the versions
   * that their `package.json` gives, to check a publication.
   */
  source: PackageSource;
  /** Folder that receives the checked tarballs; only with the `tarballs` source. */
  tarballsFolder?: string;
}

/** Options of `pnpm packages:publish`. */
export interface PublishOptions {
  /** Folder of the checked tarballs, one per published package. */
  tarballsFolder: string;
}
