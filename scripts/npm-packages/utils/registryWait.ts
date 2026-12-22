/** The registry could not answer for now: another request may succeed. */
export class RegistryUnavailableError extends Error {
  override name = 'RegistryUnavailableError';
}

/**
 * Waits a number of milliseconds, with the global timer that test fake timers control.
 *
 * @param delayMs - Time to wait.
 * @returns Once the time has passed.
 */
function wait(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

/** What a look at the registry says of an expected version. */
interface VersionLook {
  /** The version, such as `@fanal/ui@0.3.0`. */
  label: string;
  /** Whether the registry shows it. */
  isVisible: boolean;
  /** Why the registry could not answer; `undefined` when it did. */
  failure?: string;
}

/** Parameters of {@link waitForVersions}. */
export interface WaitForVersionsParams {
  /** Expected version of each package, by package name. */
  versions: Readonly<Record<string, string>>;
  /** Reads the versions of a package that the registry shows. */
  readVersions: (name: string) => Promise<readonly string[]>;
  /** Longest wait, all packages together, in milliseconds. */
  limitMs: number;
  /** Wait between two looks, in milliseconds. */
  intervalMs: number;
  /** Called before each wait, with the reason of the wait. */
  onWait?: (reason: string) => void;
}

/**
 * Waits until the registry shows the version of every package. A version it does not show, and
 * a {@link RegistryUnavailableError}, lead to another look; any other error ends the wait.
 *
 * @returns Once every version is visible.
 * @throws {Error} When the limit is reached, with the missing versions and the last failure of
 *   the registry; or at once, the error of `readVersions` that no wait can solve.
 * @example
 * await waitForVersions({
 *   versions: { '@fanal/ui': '0.3.0' },
 *   readVersions: fetchVisibleVersions,
 *   limitMs: 900_000,
 *   intervalMs: 20_000,
 * });
 */
export async function waitForVersions({
  versions,
  readVersions,
  limitMs,
  intervalMs,
  onWait,
}: WaitForVersionsParams): Promise<void> {
  const deadline = Date.now() + limitMs;
  let pending = Object.entries(versions);
  let lastFailure: string | undefined;

  const look = async ([name, version]: [string, string]): Promise<VersionLook> => {
    const label = `${name}@${version}`;
    try {
      const shown = await readVersions(name);
      return { label, isVisible: shown.includes(version) };
    } catch (error) {
      if (error instanceof RegistryUnavailableError) {
        return { label, isVisible: false, failure: error.message };
      }
      throw error;
    }
  };

  for (;;) {
    const looks = await Promise.all(pending.map(look));
    pending = pending.filter((_entry, index) => looks[index]?.isVisible !== true);
    if (pending.length === 0) {
      return;
    }

    const missing = looks
      .filter(({ isVisible }) => !isVisible)
      .map(({ label }) => label)
      .join(' and ');
    const failure = looks.find((result) => result.failure !== undefined)?.failure;
    lastFailure = failure ?? lastFailure;

    const isOutOfTime = Date.now() + intervalMs > deadline;
    if (isOutOfTime) {
      const failureNote =
        lastFailure === undefined ? '' : ` Last failure of the registry: ${lastFailure}`;
      throw new Error(
        `npm accepted the publication of ${missing}, but the registry does not show it yet, ` +
          `after ${String(Math.round(limitMs / 60_000))} minutes. ` +
          `See docs/ci.md, "Next releases", before running the job again.${failureNote}`,
      );
    }
    onWait?.(failure ?? `${missing} not visible yet.`);
    await wait(intervalMs);
  }
}
