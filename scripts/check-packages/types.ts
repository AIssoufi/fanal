/** Fields of a packed `package.json` that the check reads; every one may be missing. */
export interface PackageManifest {
  /** Name of the package, such as `@fanal/ui`. */
  name?: string;
  /** Version of the package, such as `0.1.0`. */
  version?: string;
  /** `true` when npm must refuse to publish the package. */
  private?: boolean;
  /** SPDX identifier of the license, such as `PolyForm-Noncommercial-1.0.0`. */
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
}
