import { execFileSync } from 'node:child_process';

/** Parameters of {@link run}. */
interface RunParams {
  /** Command to start. */
  command: string;
  /** Its arguments. */
  args: readonly string[];
  /** Folder to start it in. */
  cwd: string;
}

/**
 * Starts a command, shows its output and waits for it.
 *
 * @throws {Error} When the command exits with an error.
 */
export function run({ command, args, cwd }: RunParams): void {
  console.log(`\n$ ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

/**
 * Prints the problems of a step and ends the check when there are some.
 *
 * @param problems - Problems found, by subject (a tarball, the app).
 * @throws {Error} When a subject has at least one problem.
 */
export function reportProblems(problems: Record<string, readonly string[]>): void {
  const failing = Object.entries(problems).filter(([, list]) => list.length > 0);
  if (failing.length === 0) {
    return;
  }

  for (const [subject, list] of failing) {
    console.error(`\n${subject}:`);
    for (const problem of list) {
      console.error(`  - ${problem}`);
    }
  }
  throw new Error('The packages cannot be published as they are.');
}
