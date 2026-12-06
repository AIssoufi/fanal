import { copyFileSync, mkdirSync } from 'node:fs';
import { basename, join } from 'node:path';

/** Parameters of {@link copyFiles}. */
export interface CopyFilesParams {
  /** Folder that holds the files. */
  from: string;
  /** Folder to copy them into, made when it is missing. */
  to: string;
  /** Names of the files, without a folder. */
  files?: readonly string[];
}

/**
 * Copies some files of a folder into another one, so that `staticDirs` of Storybook, which serves
 * whole folders, serves these files alone. A missing file throws, so that the build stops rather
 * than publish a site without it.
 *
 * @param params The folders and the names of the files.
 * @returns The paths of the copies.
 * @throws When a name holds a folder, or when a file is missing.
 * @example
 * copyFiles({ from: interFiles, to: cacheDir, files: ['inter-latin-400-normal.woff2'] });
 */
export function copyFiles({ from, to, files = [] }: CopyFilesParams): string[] {
  const nameWithFolder = files.find((file) => basename(file) !== file || file === '');
  if (nameWithFolder !== undefined) {
    throw new Error(`Expected a file name without a folder, got "${nameWithFolder}".`);
  }

  mkdirSync(to, { recursive: true });
  return files.map((file) => {
    const copy = join(to, file);
    copyFileSync(join(from, file), copy);
    return copy;
  });
}
